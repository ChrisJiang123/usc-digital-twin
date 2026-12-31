# USC Digital Twin

A walkable 3D model of the University Park campus of the University of Southern California, in a browser tab. It opens in English; one press (the 中文 button or the `K` key) turns everything into Chinese, signs on the buildings included.

**Open it: https://usc-digital-twin.vercel.app**

An unofficial fan project, not connected with, authorised or endorsed by the university.

[中文说明](#中文说明)

![Walking on campus](docs/walk.jpg)

| Entrance | Evening | From above |
| --- | --- | --- |
| ![Entrance](docs/entrance.jpg) | ![Evening](docs/evening.jpg) | ![Campus](docs/campus.jpg) |

| Leavey Library | Campus bus |
| --- | --- |
| ![Leavey Library](docs/leavey.jpg) | ![Campus bus](docs/shuttle.jpg) |

| Tommy Trojan |
| --- |
| ![Tommy Trojan](docs/warrior.jpg) |

## Open it

**Single file.** Download [`dist/usc-virtual-campus.html`](dist/usc-virtual-campus.html) and open it in a recent Chrome, Edge or Safari. It works offline.

**From source.** The page loads its data over HTTP, so it needs a small web server:

```sh
npm start            # http://localhost:8080
```

Any other static server works too, for example `python3 -m http.server 8080`.

**On Vercel.** Import the repository as it is. `tools/vercel.mjs` copies the page and its data to `public/`, which is what gets served; nothing needs setting in the dashboard. It also adds Vercel Web Analytics, which counts visits to the hosted page. The offline file and local copies don't have it.

**GitHub Pages.** Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`. The site then runs from the repository as it is.

**Rebuild the single file** after changing the source:

```sh
npm install
npm run build
```

## Controls

| Key | What it does |
| --- | --- |
| `W A S D`, mouse | Walk and look around |
| `Shift`, `Space` | Run, jump |
| `E` | Enter or leave a building, take the elevator, sit, talk, board |
| `B` `F` `G` | Bike, disc, fly |
| `M` `L` | Map (scroll to zoom, drag to move), list of places |
| `P` `Q` | Photo, gestures |
| `K` | English / 中文 |

Touch screens get a stick and buttons.

## What is real and what is not

- Building outlines, doors, planting beds and more than 4,600 trees with their species come from public survey layers; the ground follows the 2023 USGS lidar survey, with roads and walks evened out along the measured slope.
- 211 classrooms in 20 teaching buildings carry their published room number, seat count and type of seating. Where each one lies on its floor, and all other rooms and corridors, are laid out automatically. They are not the real floor plans.
- Street names and the crossings with traffic signals come from OpenStreetMap. Cars, shuttles and people on foot keep to the lights; how long each one stays green is a guess, and the poles stand where there is room by the kerb.
- Fifteen interiors are modelled by hand from public sources.
- Windows and the design of the entrances follow the age and style of each building. They are not surveyed one by one.
- The two bus lines, their stops and their hours are the ones the university publishes (looked up in December 2026). Between stops the buses take the shortest way over the real streets, stops beyond the edge of the map are left out, and here they run all day.
- The outside of Leavey Library is modelled by hand from its surveyed outline, the aerial photograph and published photographs.
- People and their lines are invented. Tommy Trojan is modelled by hand after photographs of Roger Noble Burnham's bronze of 1930 and its plinth, at real size; the university's seal on the front is replaced by a laurel and torch of our own, and the relief of running men, the back and the details no photograph showed are our reading of written descriptions. The other statues are generic shapes.

## Layout

| Path | Contents |
| --- | --- |
| `index.html` | Page, menus and styles |
| `js/main.js` | Start-up, game loop, input |
| `js/ground.js`, `terrain.js`, `steps.js` | Paving, lawns, roads, slopes and stairs |
| `js/plants.js`, `street.js` | Trees, shrubs and flower beds; traffic signals and street signs |
| `js/post.js` | The finished picture: shading in corners, glow, colour |
| `js/buildings.js`, `portals.js`, `signs.js`, `detail.js`, `landmarks.js` | Facades, entrances, names, relief, landmark buildings |
| `js/plan.js`, `rooms.js`, `rooms2.js`, `campus.js`, `furn.js`, `inside.js`, `visit.js` | Interiors |
| `js/people.js`, `social.js`, `player.js`, `travel.js`, `life.js`, `wild.js` | People, movement, routes, the two bus lines, everyday things |
| `js/leavey.js` | Leavey Library, its terrace and the pool |
| `js/warrior.js`, `data/warrior.bin` | Tommy Trojan on his plinth: a light mesh in three grades with the relief of a 3-million-triangle model baked into textures, and the reliefs and lettering of the plinth |
| `js/mapview.js` | The big map |
| `js/lang.js` | The two languages |
| `data/` | Prepared map data, terrain, characters, sounds |
| `tools/build-single.mjs` | Builds the single file |
| `tools/vercel.mjs` | Prepares the hosted page |

Add `?q=0`, `?q=1` or `?q=2` to the address for the smooth, standard or fine setting, `?fx=1` or `?fx=0` to switch the cinematic light on or off (it is on by default with a strong graphics card, and there is a switch in the menu), and `?lang=zh` to open in Chinese.

## Sources and licences

See [THIRD_PARTY.md](THIRD_PARTY.md).

---

## 中文说明

在浏览器里走进南加州大学大学公园校区的三维模型。打开时是英文，按一下「中文」按钮或 `K` 键，界面、楼名和招牌全部变成中文。

爱好者作品，与南加州大学无关，未获其授权或认可。

**直接玩**：下载 [`dist/usc-virtual-campus.html`](dist/usc-virtual-campus.html)，用新版 Chrome、Edge 或 Safari 打开，不用联网。

**跑源码**：`npm start`，然后打开 http://localhost:8080 。

**放到 GitHub Pages**：Settings → Pages → Deploy from a branch → 选 `main` 和 `/ (root)`。

**部署到 Vercel**：直接导入仓库即可，设置都在 `vercel.json` 里。线上版带 Vercel 的访问统计，离线单文件和本地运行不带。

**改完源码重新打包单文件**：`npm install`，再 `npm run build`。

操作：`WASD` 走动，鼠标转视角，`Shift` 跑，`空格` 跳，`E` 进出楼、坐电梯、坐下、说话，`B` 骑车，`F` 飞盘，`G` 飞行，`M` 地图（滚轮缩放，按住拖动），`L` 地点列表，`P` 拍照，`Q` 动作，`K` 切换语言。

楼的轮廓、门的位置、花坛和 4,600 多棵树来自公开测绘数据，地面起伏来自 USGS 2023 年激光测高，道路和步道按测得的坡度找平。20 栋教学楼里 211 间教室的房号、座位数和座椅类型是真实的，但教室在楼层里的位置和其余房间由程序排布，不是真实平面图。窗户和入口造型按每栋楼的年代和风格生成，不是逐个测绘。街名和有红绿灯的路口来自 OpenStreetMap，车、校车和行人都会看灯，灯的时长是估的。两条校车线的站点和时刻是学校公布的（2026 年 12 月查），站与站之间按真实街道取最短的走法，伸到地图外面的几站没有画，这里的车全天都跑。利维图书馆的外观照测绘轮廓、航拍图和公开照片手工重做。

校园中心的特洛伊勇士像按真实尺寸、照着罗杰·诺布尔·伯纳姆 1930 年的原作照片手工建模；石座正面的校徽圆章换成了自己画的月桂和火炬，跑步浮雕、背面和照片里看不清的细节是按文字资料推想的。

菜单里有「电影感光影」开关，显卡够强时默认打开；也可以在地址后面加 `?fx=1` 或 `?fx=0`。
