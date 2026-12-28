import { Du } from './lang.js';
// Real names of the campus buildings: code: 'English|中文|kind|lettering over the door'.
// kinds: c teaching, s science, e engineering, b business, a art and design, m music, r residence hall, o offices, g sport, h health,
//        t theatre, l library, d student life, w worship, u museum, k shops, p parking, x private
const T = `AHF:Allan Hancock Foundation Building|艾伦·汉考克基金会大楼|s|ALLAN HANCOCK FOUNDATION
ALM:Widney Alumni House|威德尼校友楼|u|WIDNEY ALUMNI HOUSE
ANN:Wallis Annenberg Hall|瓦利斯·安嫩伯格楼|c|WALLIS ANNENBERG HALL
BRI:Bridge Memorial Hall|布里奇纪念楼|s|BRIDGE MEMORIAL HALL
CIC:Cale and Irani Residential College|凯尔与伊拉尼住宿书院|r|CALE AND IRANI RESIDENTIAL COLLEGE
CLS:Los Angeles Memorial Coliseum|洛杉矶纪念体育场|g|LOS ANGELES MEMORIAL COLISEUM
CRC:Cowlings and Ilium Residential College|考林斯与伊利昂住宿书院|r|COWLINGS AND ILIUM RESIDENTIAL COLLEGE
CTF:Colich Track and Field Center|科利奇田径中心|g|COLICH TRACK AND FIELD CENTER
DCC:Davidson Conference Center|戴维森会议中心|o|DAVIDSON CONFERENCE CENTER
DRB:Denney Research Center|丹尼研究中心|e|DENNEY RESEARCH CENTER
EPS:Figueroa Street Structure|菲格罗亚街停车楼|p|FIGUEROA STREET STRUCTURE
GAP:Galen Athletic Pavilion|盖伦训练馆|g|GALEN ATHLETIC PAVILION
GCS:Ginsburg Human-Centered Computation Hall|金斯伯格人本计算楼|e|GINSBURG HALL
GEC:Galen Center|盖伦中心|g|GALEN CENTER
HSH:Hazel and Stanley Hall Building|霍尔财务服务楼|o|HAZEL AND STANLEY HALL
IYH:Iovine and Young Hall|艾欧文与扬楼|a|IOVINE AND YOUNG HALL
JFF:Jill and Frank Fertitta Hall|弗蒂塔楼|b|JILL AND FRANK FERTITTA HALL
JHH:John Hubbard Hall|约翰·哈伯德楼|o|JOHN HUBBARD HALL
KAP:Kaprielian Hall|卡普里利安楼|c|KAPRIELIAN HALL
KDC:Kaufman International Dance Center|考夫曼国际舞蹈中心|d2|GLORYA KAUFMAN INTERNATIONAL DANCE CENTER
LAB:La Sorbonne Apartments|索邦公寓|x|LA SORBONNE
MBC:MacDonald Becket Center|麦克唐纳·贝克特中心|o|MACDONALD BECKET CENTER
MCC:McClintock Building|麦克林托克楼|o|McCLINTOCK BUILDING
MHC:McCarthy Honors College|麦卡锡荣誉书院|r|KATHLEEN L. McCARTHY HONORS COLLEGE
MRC:McMorrow and Priam Residential College|麦克莫罗住宿书院|r|PRIAM RESIDENTIAL COLLEGE
MRF:Montgomery Ross Fisher Building|蒙哥马利·罗斯·费舍尔楼|c|MONTGOMERY ROSS FISHER BUILDING
MTS:Marks Tennis Stadium|马克斯网球场|g|DAVID X. MARKS TENNIS STADIUM
NBC:Nemirovsky and Bohnett Residential College|内米罗夫斯基与博内特住宿书院|r|NEMIROVSKY AND BOHNETT RESIDENTIAL COLLEGE
OCW:Moulton Organic Chemistry Wing|莫尔顿有机化学楼|s|MOULTON ORGANIC CHEMISTRY WING
PED:Physical Education Building|体育楼|g|PHYSICAL EDUCATION BUILDING
PHE:Charles Lee Powell Hall|鲍威尔楼|e|CHARLES LEE POWELL HALL
PSD:Royal Street Structure|皇家街停车楼|p|ROYAL STREET STRUCTURE
PSO:Flower Street Structure|花街停车楼|p|FLOWER STREET STRUCTURE
PSA:Downey Way Structure|唐尼路停车楼|p|DOWNEY WAY STRUCTURE
PSB:Jefferson Boulevard Structure|杰斐逊大道停车楼|p|JEFFERSON BOULEVARD STRUCTURE
PSX:McCarthy Way Structure|麦卡锡路停车楼|p|McCARTHY WAY STRUCTURE
SHP:Shrine Parking Structure|神殿停车楼|p|SHRINE PARKING STRUCTURE
SCA:School of Cinematic Arts|电影艺术学院|f|SCHOOL OF CINEMATIC ARTS
SCB:Cinematic Arts Building B|电影艺术学院 B 楼|f|CINEMATIC ARTS BUILDING B
SCC:Cinematic Arts Building C|电影艺术学院 C 楼|f|CINEMATIC ARTS BUILDING C
SCX:Cinematic Arts Building D|电影艺术学院 D 楼|f|CINEMATIC ARTS BUILDING D
SCE:Cinematic Arts Building E|电影艺术学院 E 楼|f|CINEMATIC ARTS BUILDING E
SCI:Interactive Media Building|互动媒体楼|f|INTERACTIVE MEDIA BUILDING
SCS:Cinematic Arts Stages|电影艺术学院摄影棚|f|CINEMATIC ARTS STAGES
SCD:Scene Dock Theatre|布景坞剧场|t2|SCENE DOCK THEATRE
SHS:Stauffer Hall of Science|斯托弗科学楼|s|STAUFFER HALL OF SCIENCE
SLH:Stauffer Science Lecture Hall|斯托弗科学报告厅|c|STAUFFER SCIENCE LECTURE HALL
SPA:Shrine Place Apartments|神殿公寓|x|SHRINE PLACE
SSC:Seaver Science Center|西弗科学中心|s|SEAVER SCIENCE CENTER
SSL:Seaver Science Library|西弗科学图书馆|l|SEAVER SCIENCE LIBRARY
STO:Stonier Hall|斯托尼尔楼|o|STONIER HALL
SWC:Social Work Center|社会工作中心|c|SOCIAL WORK CENTER
TCC:Ronald Tutor Campus Center|罗纳德·塔特校园中心|d|RONALD TUTOR CAMPUS CENTER
THH:Mark Taper Hall of Humanities|马克·泰珀人文楼|c|MARK TAPER HALL OF HUMANITIES
TTL:Technical Theatre Laboratory|舞台技术实验室|t2|TECHNICAL THEATRE LABORATORY
UGB:University Gardens Building|大学花园楼|o|UNIVERSITY GARDENS BUILDING
USH:USC Hotel|南加大酒店|k2|USC HOTEL
UVO:University Village One|大学村一号楼|k|UNIVERSITY VILLAGE ONE
ZHS:James H. Zumberge Hall of Science|尊伯格科学楼|s|JAMES H. ZUMBERGE HALL OF SCIENCE
RGL:Ralph and Goldy Lewis Hall|刘易斯楼|c|RALPH AND GOLDY LEWIS HALL
CUB:USC Credit Union|南加大信用合作社|o|USC CREDIT UNION
UHR:Campus Restaurant|校园餐厅|k|RESTAURANT
URH:University Residence Hall|大学宿舍楼|r|UNIVERSITY RESIDENCE HALL
EVK:Elisabeth von KleinSmid Hall|冯·克莱因斯密德宿舍|r|ELISABETH VON KLEINSMID HALL
HRH:May Ormerod Harris Residence Hall|哈里斯宿舍|r|HARRIS RESIDENCE HALL
COL:College Residence Hall|学院宿舍楼|r|COLLEGE RESIDENCE HALL
BSR:Birnkrant Residence Hall|伯恩克兰特宿舍|r|BIRNKRANT RESIDENCE HALL
KSH:University Club at King Stoops Hall|大学俱乐部|o|UNIVERSITY CLUB
DMC:Dr. Joseph Medicine Crow Center|梅迪辛·克罗国际与公共事务中心|c|DR. JOSEPH MEDICINE CROW CENTER
BMH:Booth Ferris Memorial Hall|布思·费里斯排练厅|m|BOOTH FERRIS MEMORIAL HALL
RHM:Virginia Ramo Hall of Music|拉莫音乐厅|m|VIRGINIA RAMO HALL OF MUSIC
MUS:Raubenheimer Music Faculty Building|劳本海默音乐教员楼|m|RAUBENHEIMER MUSIC FACULTY BUILDING
BIT:Bing Theatre|宾剧院|t|BING THEATRE
ADM:Bovard Administration Building|博瓦德行政楼|t|BOVARD ADMINISTRATION BUILDING
RRB:Rapp Engineering Research Building|拉普工程研究楼|e|RAPP ENGINEERING RESEARCH BUILDING
CEM:Center for Electron Microscopy|电子显微中心|s|CENTER FOR ELECTRON MICROSCOPY
LJS:Laird J. Stabler Memorial Hall|斯特布勒纪念楼|s|LAIRD J. STABLER MEMORIAL HALL
ACB:Ahmanson Center for Biological Research|阿曼森生物研究中心|s|AHMANSON CENTER
LHI:Loker Hydrocarbon Institute|洛克碳氢化合物研究所|s|LOKER HYDROCARBON INSTITUTE
LTS:Loker Track Stadium|洛克田径场|g|LOKER TRACK STADIUM
HER:Heritage Hall|传承大厅|u|HERITAGE HALL
CAR:Cardinal Gardens|红花园公寓|r|CARDINAL GARDENS
MCO:McClintock Apartments One|麦克林托克公寓一号楼|x|McCLINTOCK APARTMENTS
MCK:McClintock Apartments Two|麦克林托克公寓二号楼|x|McCLINTOCK APARTMENTS
KOH:King Olympic Hall of Champions|金氏奥运冠军馆|g|KING OLYMPIC HALL OF CHAMPIONS
WTO:Webb Tower|韦布塔楼宿舍|r|WEBB TOWER
DEN:Norris Dental Science Center|诺里斯牙科科学中心|h|NORRIS DENTAL SCIENCE CENTER
GER:Andrus Gerontology Center|安德勒斯老年学中心|c|ANDRUS GERONTOLOGY CENTER
OHE:Olin Hall of Engineering|奥林工程楼|e|OLIN HALL OF ENGINEERING
TSA:Terrace Apartments|露台公寓|x|TERRACE APARTMENTS
HAP:Helena Apartments|海伦娜公寓|x|HELENA
CNG:Cardinal 'N' Gold|红金公寓|x|CARDINAL 'N' GOLD
CAP:Century Apartments|世纪公寓|r|CENTURY APARTMENTS
SHR:Shrine Auditorium|神殿礼堂|t|SHRINE AUDITORIUM
UAC:Uytengsu Aquatics Center|尤滕苏水上运动中心|g|UYTENGSU AQUATICS CENTER
GFS:Grace Ford Salvatori Hall|格蕾丝·福特·萨尔瓦托里楼|c|GRACE FORD SALVATORI HALL
JEF:Jefferson Building|杰斐逊楼|o|JEFFERSON BUILDING
PKS:Parkside Apartments|公园边公寓|r|PARKSIDE APARTMENTS
IRC:International Residential College|国际住宿书院|r|INTERNATIONAL RESIDENTIAL COLLEGE
NCT:Eileen Norris Cinema Theatre|艾琳·诺里斯电影院|t|EILEEN NORRIS CINEMA THEATRE
WPH:Waite Phillips Hall of Education|韦特·菲利普斯教育楼|c|WAITE PHILLIPS HALL
SOS:Social Sciences Building|社会科学楼|c|SOCIAL SCIENCES BUILDING
MCB:Michelson Center for Convergent Bioscience|迈克尔逊融合生物科学中心|s|MICHELSON CENTER FOR CONVERGENT BIOSCIENCE
TYL:Tyler Building|泰勒楼|o|TYLER BUILDING
LAW:Musick Law Building|穆西克法学楼|w2|ELVON AND MABEL MUSICK LAW BUILDING
VHE:Vivian Hall of Engineering|维维安工程楼|e|VIVIAN HALL OF ENGINEERING
TMC:Music Complex|音乐综合楼|m|THE MUSIC COMPLEX
CTV:Carson Television Center|卡森电视中心|f|CARSON TELEVISION CENTER
AES:Schoenfeld Symphonic Hall|舍恩菲尔德交响厅|m|SCHOENFELD SYMPHONIC HALL
ASC:Annenberg School for Communication|安嫩伯格传播学院|c|ANNENBERG SCHOOL FOR COMMUNICATION
CLA:Coliseum Annex|体育场附楼|o|COLISEUM ANNEX
UGW:University Gateway|大学门户公寓|k|UNIVERSITY GATEWAY
DAB:Dick Wolf Drama Center|迪克·沃尔夫戏剧中心|t|DICK WOLF DRAMA CENTER
HUC:Hebrew Union College|希伯来联合学院|c|HEBREW UNION COLLEGE
ESH:Engemann Student Health Center|恩格曼学生健康中心|h|ENGEMANN STUDENT HEALTH CENTER
URC:University Religious Center|大学宗教中心|o|UNIVERSITY RELIGIOUS CENTER
BDF:Dedeaux Field|迪多棒球场|g|DEDEAUX FIELD
BFC:Bloom Football Performance Center|布卢姆橄榄球训练中心|g|BLOOM FOOTBALL PERFORMANCE CENTER
STU:Gwynn Wilson Student Union|格温·威尔逊学生联合楼|d|GWYNN WILSON STUDENT UNION
CAS:College Academic Services Building|学院教务楼|o|COLLEGE ACADEMIC SERVICES
SAL:Salvatori Computer Science Center|萨尔瓦托里计算机科学中心|e|HENRY SALVATORI COMPUTER SCIENCE CENTER
JWS:John Williams Scoring Stage|约翰·威廉姆斯配乐棚|m|JOHN WILLIAMS SCORING STAGE
TGF:Town and Gown|镇与袍宴会厅|o|TOWN AND GOWN
ACC:Leventhal School of Accounting|利文撒尔会计学院|b|LEVENTHAL SCHOOL OF ACCOUNTING
HOH:Hoffman Hall of Business Administration|霍夫曼工商管理楼|b|HOFFMAN HALL
JMC:John McKay Center|约翰·麦凯中心|g|JOHN McKAY CENTER
BKS:Pertusati University Bookstore|佩图萨蒂大学书店|k|UNIVERSITY BOOKSTORE
LVL:Thomas and Dorothy Leavey Library|利维图书馆|l|THOMAS AND DOROTHY LEAVEY LIBRARY
HAR:Harris Hall and Fisher Museum|哈里斯楼与费舍尔美术馆|a|HARRIS HALL · FISHER MUSEUM OF ART
VPD:Verna and Peter Dauterive Hall|多特里夫楼|c|VERNA AND PETER DAUTERIVE HALL
JKP:Popovich Hall|波波维奇楼|b|POPOVICH HALL
BHE:Biegler Hall of Engineering|比格勒工程楼|e|BIEGLER HALL OF ENGINEERING
LRC:General William Lyon University Center|莱昂活动中心|g|LYON UNIVERSITY CENTER
SKS:Steven and Kathryn Sample Hall|桑普尔楼|o|STEVEN AND KATHRYN SAMPLE HALL
TRH:Troy Hall|特洛伊宿舍|r|TROY HALL
OSP:Our Savior Parish and Caruso Catholic Center|救世主堂与卡鲁索天主教中心|w|OUR SAVIOR PARISH
RWS:Rawlinson Stadium|罗林森球场|g|RAWLINSON STADIUM
EEB:Hughes Aircraft Electrical Engineering Center|休斯电气工程中心|e|HUGHES ELECTRICAL ENGINEERING CENTER
RTH:Ronald Tutor Hall of Engineering|罗纳德·塔特工程楼|e|RONALD TUTOR HALL
SGM:Seeley G. Mudd Building|西利·马德大楼|s|SEELEY G. MUDD BUILDING
DNI:Dornsife Neuroscience Imaging Center|多恩西夫神经影像中心|h|DORNSIFE NEUROIMAGING CENTER
HNB:Hedco Neurosciences Building|赫德科神经科学楼|s|HEDCO NEUROSCIENCES BUILDING
HED:Hedco Petroleum and Chemical Engineering Building|赫德科化工楼|e|HEDCO BUILDING
RRI:Ray R. Irani Hall|伊拉尼楼|s|RAY R. IRANI HALL
MHP:Mudd Memorial Hall of Philosophy|马德哲学纪念楼|l|SEELEY WINTERSMITH MUDD MEMORIAL HALL
FIG:Figueroa Building|菲格罗亚楼|o|FIGUEROA BUILDING
PTD:Pardee Tower|帕迪塔楼宿舍|r|PARDEE TOWER
PRB:Parkside Arts and Humanities College|公园边艺术人文书院|r|PARKSIDE ARTS AND HUMANITIES COLLEGE
DML:Edward L. Doheny Jr. Memorial Library|多希尼纪念图书馆|l|EDWARD L. DOHENY JR. MEMORIAL LIBRARY
DMT:Marks Tower|马克斯塔楼宿舍|r|MARKS TOWER
SUN:Sunset Apartments|日落公寓|x|SUNSET
WAH:Watt Hall of Architecture and Fine Arts|瓦特建筑与美术楼|a|WATT HALL
PCE:Neely Petroleum and Chemical Engineering Building|尼利石油与化工楼|e|NEELY BUILDING
LCA:Lambda Chi Alpha|兰姆达兄弟会|x|
HSR:Hoover Street Residence|胡佛街宿舍|x|
ABA:Anna Bing Arnold Child Care Center|安娜·宾·阿诺德托儿中心|x|CHILD CARE CENTER
ABX:Child Care Center Annex|托儿中心附楼|x|
ECT:Early Childhood Training Center|幼儿教育中心|x|
JEP:Joint Educational Project House|联合教育项目楼|o|JOINT EDUCATIONAL PROJECT
AHN:Ahn Family House|安昌浩故居|o|AHN FAMILY HOUSE
CLH:College House|学院小楼|o|COLLEGE HOUSE
TUS:Tuscany Apartments|托斯卡纳公寓|x|TUSCANY
TRF:Dornsife Temporary Research Facility|多恩西夫临时研究楼|x|
ZMT:Zone Management Trailer|片区管理处|x|
FTO:Facilities Trailer|后勤拖车|x|
DFB:Field Maintenance Building|场地维护楼|x|
MCT:McCulloch Townhomes|麦卡洛克联排|x|
CAO:Century Apartments Office|世纪公寓办公室|x|`;
// other things on the map that carry no campus code
const O = { 'BMO Stadium': ['BMO 体育场', 'g'], 'Lucas Museum of Narrative Art': ['卢卡斯叙事艺术博物馆', 'u'], 'Natural History Museum of Los Angeles County': ['洛杉矶县自然历史博物馆', 'u'], 'California Science Center': ['加州科学中心', 'u'], 'California African American Museum': ['加州非裔美国人博物馆', 'u'], 'Samuel Oschin Air and Space Center': ['奥斯钦航空航天中心', 'u'], 'Space Shuttle Endeavour': ['奋进号旧展馆', 'x'], 'Roy A. Anderson Recreation Center': ['罗伊·安德森康乐中心', 'g'], 'Los Angeles Fire Department Station 15': ['洛杉矶消防局 15 站', 'x'], 'Dr. Theodore T. Alexander Science Center School': ['亚历山大科学中心小学', 'x'], 'Icon Plaza': ['艾肯广场公寓', 'x'], 'University of Southern California Hillel Foundation': ['希勒尔中心', 'x'], 'Taco Bell': ['塔可钟', 'x'], 'Lorsch Family Pavilion': ['洛什馆', 'x'], 'Wallis Annenberg Building for Science Learning and Innovation': ['安嫩伯格科学学习楼', 'x'], 'SKETCH Foundation Gallery Air and Space Exhibits': ['航空航天展厅', 'x'], 'The Church of Jesus Christ of Latter-day Saints': ['后期圣徒教会', 'x'] };
// private houses, flats and shops nearby
const HOUSES = { "Alpha Epsilon Pi": '阿尔法·伊普西隆·派兄弟会', "Gamma Epsilon Omega": '伽马·伊普西隆·欧米伽会所', "Delta Chi Fraternity": '德尔塔·齐兄弟会', "Sigma Chi Fraternity": '西格马·齐兄弟会', "Ahmanson Center For Biological Research Animal Section": '阿曼森生物研究中心动物部', "Severance Street House": '塞弗伦斯街小楼', "Honor'S House Residence": '荣誉生公寓', "Alpha Delta Chi House": '阿尔法·德尔塔·齐会所', "Thirtieth Street House Two": '三十街二号小楼', "Thirtieth Street House": '三十街小楼', "Chez Ronne": '罗恩之家公寓', "The Bungalows": '平房公寓', "Habitat Soo Zee": '苏西公寓', "Royal Street House I": '皇家街一号小楼', "Pisa": '比萨公寓', "Roma": '罗马公寓', "Greater True Light Building-Ece": '真光堂幼教楼', "Royal Street": '皇家街公寓', "Delta Tau Delta House": '德尔塔·陶·德尔塔会所', "Belaire Apartments": '贝莱尔公寓', "Regent Apartments": '丽晶公寓', "Mardi Gras": '狂欢节公寓', "North Parking Structure": '北停车楼', "Garrett Gardens": '加勒特花园公寓', "Trojan Liquor": '特洛伊酒铺', "Jessie L. Terry Manor Apartments": '杰西·特里长者公寓', "Visitor Parking Structure": '访客停车楼', "California Science Center IMAC": '科学中心巨幕影院', "Wellnest": '韦尔内斯特诊所', "ampm": '加油站便利店', "Nupac Apartments": '努帕克公寓', "Student Housing": '学生公寓', "Zeta Beta Tau Fraternity": '泽塔·贝塔·陶兄弟会', "Sigma Phi Delta Fraternity": '西格马·斐·德尔塔兄弟会', "Senior Strong": '长者活力中心', "The Spot": '小站', "Delta Tau Delta Fraternity": '德尔塔·陶·德尔塔兄弟会', "Gakusei Kai House": '学生会馆', "Alpha Chi Omega Sorority": '阿尔法·齐·欧米伽姐妹会', "Alpha Delta Pi Sorority": '阿尔法·德尔塔·派姐妹会', "Delta Delta Delta Sorority": '三德尔塔姐妹会', "Chi Phi Fraternity": '齐·斐兄弟会', "Gamma Phi Beta Sorority": '伽马·斐·贝塔姐妹会', "Kappa Kappa Gamma Sorority": '卡帕·卡帕·伽马姐妹会', "Kappa Sigma Fraternity": '卡帕·西格马兄弟会', "Phi Sigma Kappa Fraternity": '斐·西格马·卡帕兄弟会', "County of Los Angeles - Department of Public Social Services": '洛杉矶县公共社会服务局', "Mail Stop and Card Services": '收发与校园卡服务处', "Victory! Apartments": '胜利公寓', "SSCI Building": '社会科学附楼' };
const N = {}; for (const l of T.split('\n')) { const i = l.indexOf(':'), [en, zh, kind, sign] = l.slice(i + 1).split('|'); N[l.slice(0, i)] = { code: l.slice(0, i), en, zh: Du(zh, en), kind, sign }; }
export function nameOf(b) { if (N[b.c]) return N[b.c]; if (!b.n) return null; const o = O[b.n]; if (/^Gate \d/.test(b.n)) return { code: '', en: b.n, zh: Du(b.n.replace('Gate ', '') + ' 号门', b.n), kind: 'gate', sign: b.n.toUpperCase() }; const en = b.n.trim().replace("Epsilom", "Epsilon").replace(/-Serv.*$/, ''); return { code: '', en, zh: Du(o ? o[0] : HOUSES[en] || en, en === "Honor'S House Residence" ? "Honors House Residence" : en), kind: o ? o[1] : 'x', sign: o ? en.toUpperCase() : '' }; }
export { N as NAMES };
