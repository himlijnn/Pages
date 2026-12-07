> 本内容由我原创，采用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) 协议，请规范转载或引用。

> [!WARNING]
> 本内容违反了 lowiro limited 的服务条款。

实话说，我认为这个游戏并不适合我，所以不会再深入研究了。

## 前言

最近正值 lowiro 新作 In Falsus 发售。厂商在游戏发售之前下架了试玩版（In Falsus Demo），我保留了备份，但在尝试启动游戏时发现它会启动 Steam，并进行校验。下架以后，启动游戏会提示“游戏配置文件不可用”。我开始尝试寻找方法绕过 Steam 直接启动游戏本体。

## 试玩版

试玩版使用 Unity Mono 打包，而且除资源加密以外的大部分函数没有混淆，对逆向很友好。我在年初试玩版首发时借助大模型解决了初版的资源加密，因此对游戏有略微了解。

首先想到伪造 Steam 客户端的返回数据，猜想这个方法有现成的方案，于是找到了 Goldberg Steam Emulator。下载编译好的 steam_api64.dll 并替换，启动失败了；但在预料之内。

注意到游戏还使用了 com.rlabrecque.steamworks.net.dll，这个 DLL 同样用于 Steam 校验，并且没有混淆；但是有好多的 Steam API 调用，该怎么改！尝试改了几个返回值，但是全部失败了。

思路暂时断了，抛弃大模型开始自己胡思乱想，不小心看到了 `SteamAPI` 下的这样一个函数：

```csharp
public static bool Init()
{
    InteropHelp.TestIfPlatformSupported();
    string text;
    return SteamAPI.InitEx(out text) == ESteamAPIInitResult.k_ESteamAPIInitResult_OK;
}
```
既然起名叫 `Init`，抱着试错的心态把这个函数改成了：

```csharp
public static bool Init()
{
    return true;
}
```
游戏成功启动了，此时距离正式版发售还有一个小时。我将修改后的 DLL 和试玩版本体上传到自己的 GitHub 仓库，作为存档。


## 正式版

发售当天，我在 Steam 购买了正式版，把大约 7 GiB 的本体下载下来，秒速申请退款；能不能玩到看自己的能力了。

打开资源文件，正式版使用 il2cpp 打包，并且没有看到 com.rlabrecque.steamworks.net.dll，略微有些失望。好在游戏并没有对 global-metadata.dat 加密，使用 Il2CppDumper 对 GameAssembly.dll 处理之后，被移除的函数名就全部可见了。

依旧先替换 steam_api64.dll，预料之内的启动失败。用 IDA 反编译 GameAssembly.dll，根据经验找到 `Steamworks_SteamAPI$$Init` 函数，将其修改为与上文 C# 部分相同的逻辑：

```x86asm
mov     eax, 1
retn
```
游戏启动失败；去翻了一下 AppData，找到了游戏的 Player.log 日志文件，大致浏览了一遍并注意到末尾的这些内容：

```
Uploading Crash Report
InvalidOperationException: Steamworks is not initialized.
  at Steamworks.InteropHelp.TestIfAvailableClient () [0x00000] in <00000000000000000000000000000000>:0 
  at Steamworks.SteamUser.GetSteamID () [0x00000] in <00000000000000000000000000000000>:0 
  at _K._NH..ctor () [0x00000] in <00000000000000000000000000000000>:0 
  at _K._NH._RNA (ifapp.Game.Data.DataAccess 1) [0x00000] in <00000000000000000000000000000000>:0 
  at ifapp.Game.StartUpScene.Start () [0x00000] in <00000000000000000000000000000000>:0
```
显然，日志已经告诉我们答案了。去 dnSpy 寻找试玩版中对应函数 `TestIfAvailableClient` 并且大致分析了一下：

```csharp
public static void TestIfAvailableClient()
{
    InteropHelp.TestIfPlatformSupported();
    if (CSteamAPIContext.GetSteamClient() == IntPtr.Zero && !CSteamAPIContext.Init())
    {
        throw new InvalidOperationException("Steamworks is not initialized.");
    }
}
```

函数做了一些检查；切换回 IDA 修改这个函数使其直接返回，绕过所有检查：
```x86asm
retn
```

游戏仍然启动失败。再次查看日志，Crash Report 发生了一些变化：
```
Uploading Crash Report
EntryPointNotFoundException: Unable to find an entry point named 'SteamInternal_SteamAPI_Init' in 'steam_api64'. Tried the following entry points: Unable to get function 'SteamInternal_SteamAPI_Init' because of 'C:\build\output\unity\unity\External\il2cpp\builds\external\baselib\Source\WinApi\Baselib_DynamicLibrary_WinApi.inl.h(100):Baselib_DynamicLibrary_GetFunction: The requested function was not found (0x06000001) - 找不到指定的程序。  (WinError:0000007f)
  at Steamworks.SteamAPI.InitEx (System.String& OutSteamErrMsg) [0x00000] in <00000000000000000000000000000000>:0 
  at Steamworks.SteamAPI.Init () [0x00000] in <00000000000000000000000000000000>:0 
  at MemoryPack.MemoryPackWriter.WriteValue[T] (T& value) [0x00000] in <00000000000000000000000000000000>:0 
  at ifapp.Game.StartUpScene.Start () [0x00000] in <00000000000000000000000000000000>:0
```
其中的 `InitEx` 值得注意，回顾刚刚的 C# 代码，它被 `SteamAPI` 中的 `Init` 调用：
```csharp
public static bool Init()
{
    InteropHelp.TestIfPlatformSupported();
    string text;
    return SteamAPI.InitEx(out text) == ESteamAPIInitResult.k_ESteamAPIInitResult_OK;
}
```
分析函数 `InitEx`，它调用 Steam 初始化游戏，并返回 `ESteamAPIInitResult`：

```csharp
public static ESteamAPIInitResult InitEx(out string OutSteamErrMsg)
{
    InteropHelp.TestIfPlatformSupported();
    StringBuilder stringBuilder = new StringBuilder();
    stringBuilder.Append("SteamUtils010").Append("\0");
    stringBuilder.Append("SteamNetworkingUtils004").Append("\0");
    // 此处省略大量 stringBuilder.Append
    ESteamAPIInitResult esteamAPIInitResult2;
    using (InteropHelp.UTF8StringHandle utf8StringHandle = new InteropHelp.UTF8StringHandle(stringBuilder.ToString()))
    {
        IntPtr intPtr = Marshal.AllocHGlobal(1024);
        ESteamAPIInitResult esteamAPIInitResult = NativeMethods.SteamInternal_SteamAPI_Init(utf8StringHandle, intPtr);
        OutSteamErrMsg = InteropHelp.PtrToStringUTF8(intPtr);
        Marshal.FreeHGlobal(intPtr);
        if (esteamAPIInitResult == ESteamAPIInitResult.k_ESteamAPIInitResult_OK)
        {
            if (CSteamAPIContext.Init())
            {
                CallbackDispatcher.Initialize();
            }
            else
            {
                esteamAPIInitResult = ESteamAPIInitResult.k_ESteamAPIInitResult_FailedGeneric;
                OutSteamErrMsg = "[Steamworks.NET] Failed to initialize CSteamAPIContext";
            }
        }
        esteamAPIInitResult2 = esteamAPIInitResult;
    }
    return esteamAPIInitResult2;
}
```
查看 `ESteamAPIInitResult` 的枚举定义，其中 0 代表成功：
```csharp
public const ESteamAPIInitResult k_ESteamAPIInitResult_OK = 0;
```

修改这个函数使其永远返回 0：
```x86asm
mov     eax, 0
retn
```
测试游戏，In Falsus 启动成功，并能正常游玩；此时我的申请退款也到账了。

## 总结

我之前没有接触过 Unity 逆向，这是第一次；顺便赠送了我一份价值 149.4 元的游戏。

游戏的艺术设计非常优秀，很有吸引力；但是玩法一言难尽，对我来说难以适应，新手教程都没通过。所以，与其给这游戏打个差评，“不适合我”是更合理的评价。另外，正式版并未对音频和谱面进行加密，预判了我的预判。使用工具解包获取到的资源，大部分经过拉伸，利用价值不大，略有失望。