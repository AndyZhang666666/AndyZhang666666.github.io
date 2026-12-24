# 六千转之后 · S65B40

**[打开交互模型](https://andyzhang666666.github.io/s65-lab/)** · [精细版](assets/s65.glb.gz) · [轻量版](assets/lite.glb.gz) · [使用许可](LICENSE.md)

把 E92 M3 的 4.0 升自然吸气 V8 停在任意角度，看看一根十字曲轴怎样带动八个活塞。

![S65B40 交互模型](assets/cover.jpg)

先试试这五件事。

1. **拆开看。** 拖动拆解进度，分开缸盖与缸体。点选感兴趣的零件，旋转模型，从另一侧观察它的安装位置。
2. **数两圈。** 在点火视图里每次把曲轴转过 90°，记下高亮的气缸。转满 720°，再切到单缸视图，看同一只活塞在两次上止点时分别发生了什么。
3. **从进气口往下看。** 调节节气门开度，观察八块蝶板如何一起翻转。熟悉结构后，点「挑战」试试能认出多少零件。
4. **看看进气门什么时候关。** 在「单缸」里点「进气门晚关」，滑杆会停在 558°。活塞已经越过下止点，进气门仍有升程。此处使用模型的固定凸轮型线，不能据此推断实车 VANOS 标定。
5. **把下一挡留在六千转。** 在「换挡」里选一组齿比，点「重新拉转」，然后自己决定何时升挡。可以切换六挡手动与七挡 M DCT。车速不变且离合器完全接合时，升挡后转速等于原转速乘下一挡齿比，再除以原挡齿比。拉转速度和运动画面为慢速演示。齿比见 [BMW 变速箱对比表](https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST1402%20F80-F82%20Complete%20Vehicle.pdf#page=50) 与 [E92 手动挡资料](https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST709%204th%20Generation%20M3%20Complete%20Vehicle.pdf#page=85)。

旋转、缩放或选中零件后，可用右上角分享按钮复制当前视角。手机默认轻量版，右上角说明菜单可切换画质。页面不需要注册，模型与交互在浏览器本地运行。

## 拿到模型

网页右上角的说明菜单可以直接下载精细版 GLB。上方的仓库链接提供 gzip 压缩包，解压一次即可用 Blender 等支持 glTF 2.0 的软件导入。模型单位为米。

| 版本 | 压缩大小 | 按实例展开的三角面 | 适合 |
| --- | ---: | ---: | --- |
| 精细版 | 5.68 MB | 2,959,774 | 放大查看活塞裙、喇叭口卷边和调相器端面 |
| 轻量版 | 1.93 MB | 603,656 | 手机浏览、课堂演示 |

两版均保留 45 个独立网格、609 个实例及两条动画。实例包含重复链节，不能据此推算实车零件总数。导入后建议每次只播放一条动画。第一条用 8 秒演示曲轴旋转两圈，第二条用 9.5 秒演示分解、停留与复位。

## 本地运行和修改

在 `s65-lab` 目录启动静态服务器，再用支持 WebGL 2 和 gzip 流解压的现代浏览器打开 [本地页面](http://127.0.0.1:8000/)。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

如需修改模型细节，可用下面的命令提取基础几何，重建精细版，再减面和校验。需要 Python 3.9+、NumPy 和支持 C++17 的 `c++` 编译器。`lite.py` 会自动编译同目录的 `collapse.cpp`。输出写入 `build`，网页自带文件保持原样。

```sh
mkdir -p build
gzip -dc assets/s65.glb.gz > build/s65.glb
python3 tools/refine.py --base build/s65.glb build/base.glb
python3 tools/refine.py build/base.glb build/detail.glb
python3 tools/lite.py build/detail.glb build/lite.glb
python3 tools/check.py build/detail.glb build/lite.glb
```

`refine.py` 负责新增细节，基础几何和运动曲线保存在 GLB 中。`check.py` 比较两档模型的节点、动画数据、法线和网格拓扑。网页通过节点编号定位零件，编辑后请保留节点顺序，或同步更新交互代码。

## 尺寸和适用范围

本项目独立重建了标准 4.0 升 S65B40 的主要运动机构。模型采用 90° 缸列夹角、92 mm 缸径和 75.2 mm 行程。技术背景可查阅 [BMW 第四代 M3 技术培训资料 ST709](https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST709%204th%20Generation%20M3%20Complete%20Vehicle.pdf#page=45) 和 [BMW M3 发布资料](https://www.press.bmwgroup.com/usa/article/attachment/T0017783EN_US/35231)。

模型未使用原厂 CAD 或实物扫描。缸盖、凸轮型线、链节和铸件等经过简化，省略了进气总成外壳、排气总成、部分管线和附件。点火高亮用于讲解顺序，未模拟实际点火提前角。请勿用本模型推算性能、测量装配间隙或指导维修。项目与 BMW 无隶属或赞助关系。

## 复用和署名

交互代码和工具采用 MIT 许可。模型、动画和项目截图采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.zh-hans)。转载或改编时请保留署名和许可链接，并按实际情况注明修改。[完整许可及署名示例](LICENSE.md)
