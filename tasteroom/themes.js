// Curated pairs of titles and copy. No remote assets or generative calls.
import {t} from './studies.js?v=4';
const groups=[['艺术文化','Culture'],['音乐与夜生活','Music'],['城市生活','City life'],['品牌与零售','Brands'],['科技与工作','At work'],['个人表达','Personal']];
const lines=[
'独立电影展|散场以后|三部短片，一场和导演的夜谈。|周五 19:30|红砖放映室|留座|Film festival|After the Credits|Three shorts and a late talk with the directors.|Fri 19:30|Brick Cinema|Reserve a seat',
'摄影展|岸的另一边|沿着一条河，走完十二卷胶片。|4.03 — 5.18|河边画廊|自由入场|Photography|Opposite Shore|One river, twelve rolls of film.|Apr 3 – May 18|River Gallery|Free entry',
'现代艺术展|未完成的圆|在光与影里，补上最后一道弧。|周六 14:00|白厅二层|预约导览|Modern art|Open Circle|Complete the arc in light and shadow.|Sat 14:00|White Hall|Book a tour',
'旧书交换|书页之间|夹一句话，留给下一位读者。|周日 15:00|石阶书店|带一本书来|Book exchange|In the Margins|Leave a line for the next reader.|Sun 15:00|Steps Books|Bring a book',
'爵士音乐会|午夜蓝调|低音提琴开场，钢琴接过下半夜。|周五 22:00|地下二层|现场入座|Jazz concert|Blue Midnight|Bass opens the night. Piano takes the late set.|Fri 22:00|Cellar Two|At the door',
'电子音乐节|低频潮汐|两座舞台，日落前后两种节奏。|8.17 17:30|西岸仓库|领取手环|Electronic music|Low Tide|Two stages on either side of sunset.|Aug 17 17:30|West Dock|Collect a wristband',
'黑胶唱片会|把唱片翻面|整晚只放每张唱片的第二面。|周三 20:00|阁楼唱片|带上你的唱片|Vinyl club|Side B|An evening devoted to second sides.|Wed 20:00|Attic Records|Bring a record',
'乐队演出|失真来信|四支地下乐队，一封写给城市的信。|周六 20:30|旧车库|提前半小时入场|Live bands|Feedback|Four bands write a letter to the city.|Sat 20:30|Old Garage|Doors 30 min early',
'城市漫游|慢行地图|从最后一家修表铺走到渡口。|周日 09:00|钟楼下|步行三公里|City walk|Slow Streets|From the last watchmaker to the ferry.|Sun 09:00|Clock Tower|Walk 3 km',
'咖啡市集|晨间一杯|从烘焙师手里接过第一杯。|周六 08:30|南街小院|自带杯子|Coffee market|First Cup|Meet the people behind your morning roast.|Sat 08:30|South Yard|Bring a cup',
'花艺工作坊|枝叶练习|用三种当季枝叶插一瓶春天。|周六 14:30|溪边温室|预约花材|Floristry|In Bloom|Three stems and a little spring.|Sat 14:30|Glasshouse|Book materials',
'周末露营|松林来电|越过灯火，去听一晚松涛。|周六 16:00|北坡营地|自备睡袋|Camping|Pine Calls|Leave the city lights. Sleep among the pines.|Sat 16:00|North Camp|Bring a sleeping bag',
'香水新品|雨后木调|前调是苦橙，最后留下湿雪松。|6.01 — 6.08|树影香室|预约试香|Fragrance|Wet Cedar|Bitter orange fades into cedar after rain.|Jun 1 – 8|Grove Studio|Book a tasting',
'咖啡馆开业|窗边有位|开门第一天，手冲和刚出炉的面包。|周一 07:30|梧桐路九号|欢迎入座|Opening day|Window Seat|Fresh bread and slow coffee on day one.|Mon 07:30|9 Plane St|Walk in',
'服装新品|风穿过亚麻|春夏系列，留一点空气在衣服里。|3.12 10:00|织物工坊|预约试穿|Spring collection|Air in Linen|Summer pieces with room to breathe.|Mar 12 10:00|Cloth Studio|Book a fitting',
'品牌快闪|只开三天|一百件手作器物，带着窑火的痕迹。|周五至周日|旧厂房三号|到场选购|Pop-up|Three Days|A hundred objects touched by fire.|Fri – Sun|Factory 3|Visit the shop',
'AI 发布会|让机器听懂|带一段方言，现场试试语音笔记。|周二 14:00|蓝厅|申请体验|AI launch|Hear Me|Bring an accent. Try voice notes live.|Tue 14:00|Blue Hall|Request a demo',
'产品分享会|少一步|一次删掉注册页的产品实验。|周五 16:00|开放会议室|报名旁听|Product talk|One Less Step|What happened when we removed sign-up?|Fri 16:00|Open Room|Register',
'设计工作坊|字的距离|移动一个字，看看阅读顺序怎么变。|周六 10:00|排字间|带上电脑|Design workshop|Space in Type|Move a letter and change the reading order.|Sat 10:00|Type Lab|Bring a laptop',
'创作者招募|一起造点东西|找写字、录音和拍片的人。|7.31 截止|城市创作社|提交一件作品|Open call|Make Together|Writers, filmmakers and sound artists wanted.|By Jul 31|City Studio|Send one work',
'生日邀请|长大一岁|带一首歌来，一起吹蜡烛。|周六 18:00|屋顶花园|请回复出席|Birthday|Another Year|Bring a song. Stay for cake.|Sat 18:00|Rooftop Garden|RSVP',
'毕业纪念|最后一堂课|下课铃响之后，操场见。|6.25 17:00|东操场|合影留念|Graduation|Last Bell|Meet on the field after class.|Jun 25 17:00|East Field|Join the photo',
'旅行日记|去海边的慢车|车票背面，记着沿途七座小站。|初夏|沿海支线|第一辑|Travel journal|Slow Train|Seven stations on the back of a ticket.|Early summer|Coast Line|Volume one',
'个人作品展|手边的形状|过去一年的草图、模型和小发明。|10.01 — 10.07|小楼一层|欢迎来坐|Portfolio|Objects at Hand|A year in sketches, models and inventions.|Oct 1 – 7|Ground Floor|Come in'
];
export const themes=()=>lines.map((line,i)=>{
 const group=t(...groups[Math.floor(i/4)]);
 const [kind,title,sub,when,where,action]=line.split('|').slice(t(0,6));
 return {group,copy:[kind,title,sub,group+'  /  '+String(i+1).padStart(2,'0')],details:{when,where,action}};
});
export const intents=[
 ['安静、有呼吸感','Calm and airy',['japanese','folio','editorial']],
 ['专业、值得信赖','Clear and professional',['swiss','editorial','bauhaus']],
 ['大胆、有冲击力','Bold and direct',['typewave','deconstructed','optical']],
 ['浪漫、有故事感','Romantic and cinematic',['cinema','deco','folio']],
 ['复古、有温度','Warm and nostalgic',['risograph','cutout','deco']],
 ['实验、与众不同','Experimental',['optical','typewave','deconstructed']]
];

