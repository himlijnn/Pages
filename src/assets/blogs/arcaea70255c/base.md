> 本内容由我原创，采用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) 协议，请规范转载或引用。

> [!WARNING]
> 本内容违反了 lowiro limited 的服务条款。

单纯做点好玩的，一些基础内容请看别人的博客。

## 对所有谱面启用 konzetsu 挑战

此处挑战指的是 konzetsu 曲包解锁挑战过程中特殊游玩效果，比如下隐。

Strings 搜索 `img/1080/konzetsu/chained-invade-title-`，注意伪代码上方两行的函数：

```cpp
v68 = (std::__ndk1 *)sub_EF9B28(*(_QWORD *)(qword_1BE7028 + 224));
std::to_string(v68, v69);
v70 = std::string::insert((int)&v267, 0, "img/1080/konzetsu/chained-invade-title-");
```

进入 `sub_EF9B28`，将函数改为：
```armasm
MOV     W0, #1
RET
```
这里的 1 是下隐。经过测试，此方法修改只有下隐（1），随机流速（2），天地反转（3）生效。若 hook 到更底层的实现，可以使这些效果分别独立生效。

## 歌曲 remote_dl 为 false 时播放各种视频

对于 konzetsu 曲包的歌曲，Strings 搜索 `KonzetsuSongIntroLayerBuffer`，从伪代码 654 行附近找到这样一个判断：
```cpp
if ( ((*(__int64 (__fastcall **)(__int64, int *))(*(_QWORD *)v124 + 264LL))(v124, &v197) & 1) != 0 )
```
对应的 `TBZ` 指令改为 `NOP`。

对于 finale 曲包的歌曲，修改方法类似，搜索 `FinaleSongIntroLayerBuffer`，需要改的判断在伪代码 728 行附近。对于 undyingmacula，搜索 `HiddenSongIntroLayerBuffer`，需要改的判断在伪代码 616 行附近。对于 alterego，designant，arghena，deinosphainein 使用的动态背景，不需要修改。

完成以上修改并不意味着能用了，修改后 fopen 读取的本地文件路径比较奇怪：

对于 undyingmacula，读取的**绝对路径**是 `/<id>/video.mp4` 和 `/<id>/video_audio.ogg`。对于其它所有音视频文件，读取的**绝对路径**是 `/songs/<id>/video.mp4` 和 `/songs/<id>/video_audio.ogg` 或 `/songs/<id>/video_720.mp4` 和 `/songs/<id>/video_1080.mp4`。

熟悉 Android 的读者一定知道，常规手段几乎不可访问这样的路径。因此需要对 fopen 进行一些处理，构造为可以访问的路径。对于 7.0.255c，需要修改的函数为 `sub_1505498`，改法复杂故不再细讲。推荐使用 hook。

## 世界模式随机格显示歌曲信息

Strings 搜索 `Random`，查看所在函数 `sub_C1E084` 的 xref，修改调用处上方的判断，将 `CBZ` 指令改为 `B`：

```armasm
CBZ     W8, loc_14A8DE0
```

## 修改世界模式 Beyond 章节潜力值限制

Immediate Value 搜索 0x2327（整数 8999），此处将潜力值与 8999 比较：

```armasm
LDR     X0, [X19,#qword_1BD8690@PAGEOFF]
BL      sub_1080370
LDR     W8, [X0,#0x44]
MOV     W9, #0x2327
CMP     W8, W9
B.GT    loc_11EBEF8
; 省略 ...
TBZ     W0, #0, loc_ECB2D4
```
按需修改 0x2327；或者将 `TBZ` 改为 `NOP` 禁用比较。

## 强行解锁世界模式各章节的无限地图

Strings 搜索 `button_unlock_true`，注意伪代码下方这个判断：

```cpp
if ( (sub_196B034(v2) & 1) == 0 )
```

进入 `sub_196B034`，再进入其中出现的唯一函数 `sub_1520D5C`；这个函数用来检查地图的解锁条件，其中 case 6 负责计算所在章节的累计完成步数。

```cpp
case 6:
v10 = sub_E2E830(*(_QWORD *)(a1 + 48));
    // WorldChapter::getTotalCompletedSteps
v12 = *(char **)v10;
v11 = *(char **)(v10 + 8);
    // 省略不重要的代码 ...
return v9 >= (int)std::stoi(v8, 0LL, 10LL);
```

计算后返回步数求和值与设定值的比较结果；此处进行比较：

```armasm
CMP     W20, W0
B.GE    def_1520DA8 
```
因此一个可行的修改方式是将求和结果与 0 比较：

```armasm
CMP     W20, WZR
B.GE    def_1520DA8 
```
无限地图解锁没有在线校验，而其它大部分地图均有，因此研究意义不大。






