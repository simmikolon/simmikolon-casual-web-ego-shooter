// Arena 7: das Sonnengrab – Inseln im All vor dem Schwarzen Loch, das hier die Sonne gefressen hat.
import type { ArenaDef, FixedLight, LeapDef, LightDef, PropDef, StarDef } from '../arena-def';
import { CEIL_H, type CellType, type Seg, h2 } from '../arena';
import { T } from '../../art/tiles/ids';
import { UNLOCK_WAVE } from '../data/waves';
import type { RGB } from '../../gfx/renderer';
import { type Emit, type Form, body, felsbrocken, splitter, titanenhand } from '../formen';
import { AMBER, CYAN, GHOST, LIME, MAGENTA, ORANGE, VIOLET, torch } from './common';

/**
 * Was von einer Welt übrig ist, die ein Schwarzes Loch zerrissen hat: neun Inseln, die vor ihm im Leeren treiben. In der Mitte die Altarinsel,
 * ein weites Rund aus poliertem schwarzem Stein, in dem sich der Himmel spiegelt; acht Obelisken stehen darauf, jeder glüht in einer anderen
 * Farbe. Brücken führen von ihr nach Norden zum Grabmal der Sonne, dessen Rückwand offen steht – dahinter hängt das Loch –, nach Westen in das
 * Beinkloster, nach Osten in den Totengarten, nach Süden in das Kirchenschiff ohne Dach, wo man beginnt. In den Ecken die Titaneninsel, die
 * Kristallinsel, die Glutinsel und der Folterhof: zu ihnen führen schmale Stege und die Wurfkreise (`leaps`, mechanics/wurf.ts), die einen
 * im hohen Bogen über die Leere schleudern.
 *
 * Wer danebentritt, stürzt (mechanics/leere.ts). Und immer wieder atmet das Loch ein (`pull`, mechanics/sog.ts): dann zieht es alles, was im Freien steht, nach
 * Norden. Darum stehen auf den Plätzen Mauerreste: hinter ihnen ist man sicher.
 *
 * Kartenzeichen:
 *   _ Leere   . Altarinsel   : Runenring   y Stufe   B Altar   O Obelisk   R Q Mauerreste (hoch, niedrig)   = Brücke   ^ < > Treppen   b Brüstung
 *   t Terrasse des Grabmals   # seine Mauer   m Halle   r Läufer   K Säule   A Pfeiler und d Joche der offenen Rückwand, Portal   q Sarkophag   e Tür
 *   % Mauer des Beinklosters   k Kreuzgang   P Pfeiler   , Bogen   c Hof   H Beinturm   h darin
 *   l Garten   ~ Wasser   S Gruft   s darin   w Mäuerchen   T Wurzelstock   n Kirchenschiff   N Säulenstumpf
 *   i Folterhof   I Henkersschuppen   j darin   a Asche   L Glut   V Z Fels
 *   o Titaneninsel   U Schädelmauer   W Gebein   x Kristallinsel   Y X Kristalle   p Wurfkreis   F Felsnadeln
 */
const MAP = [
  '____________________________________________________________________________________________________',
  '____________________________________________________________________________________________________',
  '____________________________________________________________________________________________________',
  '_____________________________________ttbbbbbttbbbbbttbbbbbttbbb_____________________________________',
  '_____________________________________tttttttttttttttttttttttttt_____________________________________',
  '_____________________________________#ddAddAddAddddddAddAddAdd#_____________________________________',
  '_____________________________________#mmm#mmmmmmmrrmmmmmmm#mmm#F____________________________________',
  '____________________________________F#mmm#mmmmmmmrrmmmmmmm#mmm#_____________________________________',
  '________________ooooooo_____________F#mmmemmmKmmmrrmmmKmmmemmm#F_____________xxxxx__________________',
  '_______________oooooooo_____________F#mmmemmmmmmmrrmmmmmmmemmm#F____________xxxxxxxxx_______________',
  '______________oooooooooo____________F#mmm#mmmmmmmrrmmmmmmm#mmm#F___________xxxxxxxxxxxx_____________',
  '_____________oooooooooooo___________F#mmm#mmmmmmmrrmmmmmmm#mmm#F__________xxxxxxxxxxxxx_____________',
  '___________ooooooooooooooo__________F#mmm#mmmKmmqqqqmmKmmm#mmm#___________xxxxxxYxxxxxxx____________',
  '___________ooooUUUUUUoooooo__________#mmmemmmmmmqqqqmmmmmmemmm#___________xxxxxxxxxxxxxxx___________',
  '___________ooooUUUUUUoooooo===<<=====emmmemmmmmmmrrmmmmmmmemmme=====>>===xxxxxxxxxxxYxxxx___________',
  '___________ooooUooooUoooooo===<<=====emmm#mmmmmmmrrmmmmmmm#mmme=====>>===xxxYxxxxxxxxxxxxx__________',
  '__________oooooUooooUooooooo==<<=====emmm#mmmKmmmrrmmmKmmm#mmme=====>>==xxxxxxxxXXxxxxxxxx__________',
  '__________oooooUoooooooooooo_________#mmm#mmmmmmmrrmmmmmmm#mmm#_________xxxxxxxxXxxxxxxxxx__________',
  '__________oooooUoooooooooooo_______FF#mmmemmmmmmmrrmmmmmmmemmm#_________xxxxxxxxxxxxxYxxxx__________',
  '__________oooooooooooooWoooo________F#mmmemmmmmmmrrmmmmmmmemmm#__________xxxxYxxxxxxxxxxxx__________',
  '___________ooWooooooooooooo________FF#mmm#mmmmmmmrrmmmmmmm#mmm#F_________xxxxxxxxxxxxxxxxx__________',
  '___________ooooooooooooopp___________##ee#######dddd#######ee##__________xppxxxxxYxxxxxxx___________',
  '____________oooooppooooopp__________bttttttttttttttttttttttttttb__________ppxxxxxxppxxxx____________',
  '____________oooooppooooooo__________bttttttttttttttttttttttttttb___________xxxxxxxppxxx_____________',
  '______________ooooooooooo___________tttttttttttttttttttttttttttttt__________xxxxxxxx________________',
  '____________________________________bttttttttttttttttttttttttttbt_____________xxx___________________',
  '____________________________________tttttttttttttttttttttttttttt____________________________________',
  '______________________________________tttttttttbttttbtttttttttt_____________________________________',
  '_________________________________________ttttttbttttbtttt___________________________________________',
  '___________________________________________ttttbttttbt______________________________________________',
  '_______________________________________________^^^^^^_______________________________________________',
  '_______________________________________________^^^^^^_______________________________________________',
  '_______________________________________________======______________________________lll______________',
  '_______FF____F_____F__F_____F________________..b..==b____________________________lllllll____________',
  '___FFFFFFFFFFF_____FF_FFFFF_FF_____________....b....b___________________________llllllll____________',
  '___F%%%%%%%%%%%%%%%%___%%%%%______________..............______________________lllllllllll___________',
  '___F%kkkkkkkkkkkkkkkkkkkkkk%_____________.................___________________llllllllllppl__________',
  '___F%kkkkkkkkkkkkkkkkkkkkkk%F___________....RRR......RRR..._________________lllllllllllppll_________',
  '___F%kkkkkkkkkkkkkkkkkkkkkk%F__________.....R..........R....________________SSSSSSSSllllllll________',
  '__FF%kkkP,,P,,P,,P,,P,,Pkkk%F_________........................_____________lSssssssSlllllllll_______',
  '____%kkkPccccccccccccccPkkk%_________...pp...O........O...pp...____________lessssssSlllllllll_______',
  '___F_kkk,cccccccccccccc,kkk%________....pp................pp....__________llessssssellllllllll______',
  '_____kkk,ccccccppcccccc,kkk%F_______..........::::::::..........._________llSssssssellllllllTll_____',
  '___F_kkkPccccccppccccccPkkk%FF______.........::......::...........________llSssssssSlllllllllll_____',
  '___F%kkk,cccccccccccccc,kkk%_______.........:..........:.........._______lllSSSeeSSSllllllRlllll____',
  '___F%kkk,cccccccccccccc,kkk%_______..R..O..:............:..O..R..._______lllllllllllllTlllRllllll___',
  '___F%kkkPccccccccccccccPkkk%F______..R....::............::....R..._______lllllllllllllllllRllllll___',
  '___F%kkk,cccHeeHHHHHccc,kkk%______...R....:..............:....R..._______lllllllllllll~~~llllllll___',
  '___F%kkk,cccHhhHhhhHccc,kkke=bb=b=........:.....yyyy.....:........==<=b=blllllllTllll~~~~~~llllll___',
  '___F%kkkPcccHhhHhhhecccPkkke======........:.....yBBy.....:........==<====llwwwwllllll~~~~~~~lllll___',
  '___F%kkk,cccehhhhhheccc,kkke======........:.....yBBy.....:........==<====llllllllllll~~~~~~~~llll___',
  '__FF%kkk,cccehhhHhhHccc,kkke=bb=b=........:.....yyyy.....:........==<=b=bllllllllllll~~~~~~~~llll___',
  '___F%kkkPcccHhhhHhhHcccPkkk%______...Q....:..............:....Q..._______lllllllllRl~~~~~~~~~~~~~___',
  '____%kkk,cccHhhhHhhHccc,kkk%_______..Q....::............::....Q..._______lllllllllRll~~~~~~~~~~~~___',
  '____%kkk,cccHHHHHeeHccc,kkk%_______..Q..O..:............:..O..Q..._______llTllllllRl~~~~~~~~~~~~~___',
  '___F%kkkPccccccccccccccPkkk%FF______........:..........:.........._______lllllllllwl~~~~~~~~~lll____',
  '___F%kkk,cccccccccccccc,kkk%F_______.........::......::..........________llllllllllll~~~~~~~~lll____',
  '_____kkk,ccccccppcccccc,kkk%F_______..........::::::::...........________llllwwwllllll~~~~~~llll____',
  '___F_kkkPccccccppccccccPkkk%F_______....pp................pp...._________lllllllllllll~~~~lllll_____',
  '____%kkk,cccccccccccccc,kkk%F________...pp...O........O...pp...__________lllllllllllll~~~~lllll_____',
  '__FF%kkk,cccccccccccccc,kkk%F________.........................____________lllllllllllllllllllT______',
  '____%kkkP,,P,,P,,P,,P,,Pkkk%FF________......R..........R......_____________lllllwwwwwllllllll_______',
  '___F%kkkkkkkkkkkkkkkkkkkkkk%F_________......RR........RR...._______________lllllllllllllllll________',
  '__FF%kkkkkkkkkkkkkkkkkkkkkk%F___________..................._________________llTlllllpplllll_________',
  '___F%kkkkkkkkkkkkkkkkkkkkkk%_____________............._______________________lllllllppllll__________',
  '___F%%%%%%%__%%%%%%%%%%%%%%%F_______________.......==__________________________lll____lll___________',
  '__FF_FFFF_FFFFFFFFFFF_FFFFFFFF_________________b====b_______________________________________________',
  '___F___________________F_______________________b====b_______________________________________________',
  '_______________________________________________======_______________________________________________',
  '________________________________________________====________________________________________________',
  '_______________________________________________b====b_______________________________________________',
  '_______________________________________________======_______________________________________________',
  '________________________________________________====___________________________aaa__________________',
  '_________________iiiiiiiii_____________________b====b________________________aaaaaaaa_______________',
  '________________iiiippiiiiii___________________b====b____________________aaaaaaappaaaa______________',
  '______________iiiiiippiiiippi__________________======___________________aaaaaZaappaaaaa_____________',
  '_____________iiiiiiiiiiiiippii_________________======__________________appaaaaaaaaaaaaa_____________',
  '____________iiiiiiiiiiiiiiiiiii________________b====b__________________appaaaaaaaaaaaaa_____________',
  '___________iiiiiiiiiiiiiiiiiiii_____FF_________==nnnnnn_______FF______aaaaaaaaaaaaaZaaa_____________',
  '___________iIIIIIIIiiiiiiiiwiii_______RnnnnnnnnnnnnnnnnnnnnnnRF______aaaaaaaaaaaaaaaaaVV____________',
  '__________iiIjjjjjIiiiiiiiiwii________RnnnnNnnnnnnnnnnnnNnnnnR_______aaaaaaaaaLLLaaaaaaZa___________',
  '__________iiIjjjjjeiiiiiiiiiii________QnnnnnnnnnnnnnnnnnnnnnnQ_______aaaaaaaLLLLLLLaaaaaa___________',
  '__________iiIjjjjjeiiiiiiiiiii______nnnnnnnnnnnnnnnnnnnnnnnnnnn______aaaaaaaLLLLLLLLLaaaa___________',
  '__________iiIjjjjjIiiiiiiiiiiii____nnnnnnnnNnnnnnnnnnnnnNnnnnnnn____aaaaaaaLLLLLLLLLLaaaa___________',
  '___________iIjjjjjIiiiiiiiiiiii==>=nnnnnnnnnnnnnnnnnnnnnnnnnnnnn==<<aaaaaVaaLLLLLLLLLaaaa___________',
  '____________IjjjjjIiiiiiiiiiii===>==nnnnnnnnnnnnnnnnnnnnnnnnnnnn==<<aaaaaZVaLLLLLLLLaaaaa___________',
  '____________IIeeIIIiiiiiwwwiii===>==nnnnnnnnnnnnnnnnnnnnnnnnnnnnn=<<=aaaaaaaaLLLLLLaaaaaa___________',
  '___________F_iiiiiiiiiiiiiiii_______nnQnnnnQnnnnnnnnnnnnNnnnnQnnn_____aaaaaaaaaLLLaaaaVa____________',
  '______________iiiiiiiiiiiiiii_______nnnnnnnnnnnnnnnnnnnnnnnnnnnn_________aaaZaaLLLaaaaa_____________',
  '________________iiiiiiiiiiii_________nnnnnnnnnnnnnnnnnnnnnnnnnn___________aaaaaLLLaaa_______________',
  '_________________iiiiiiiii___________nRnnnnNnnnnnnnnnnnnNnnnnR______________aaaLLLaa________________',
  '___________________iii________________RnnnnnnnnnnnnnnnnnnnnnnRF________________LLLa_________________',
  '______________________________________RnnnnnnnnnnnnnnnnnnnnnnR_________________LLL__________________',
  '______________________________________QnnnnNnnnnnnnnnnnnNnnnnQ______________________________________',
  '______________________________________nnnnnnnnnnnnnnnnnnnnnnnn______________________________________',
  '______________________________________QQnnnnnnnnnnnnnnnnnnnnQQ______________________________________',
  '________________________________________QQQQRRRRRRRRRRRRQQQQ________________________________________',
  '_______________________________________________FF_____F_____________________________________________',
  '________________________________________________F___________________________________________________',
  '____________________________________________________________________________________________________',
];
/** Höhen dazu, in Viertelschritten (nach 9 geht es mit : ; < weiter): Altarinsel und Kloster 12, Grabmal 16, Titanen- und Kristallinsel 20 */
const HEIGHTS = [
  '0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000@@@@@@@@@@@@@@@@@@@@@@@@@@0000000000000000000000000000000000000',
  '0000000000000000000000000000000000000@@@@@@@@@@@@@@@@@@@@@@@@@@0000000000000000000000000000000000000',
  '0000000000000000000000000000000000000@@@@@@@@@@@@@@@@@@@@@@@@@@0000000000000000000000000000000000000',
  '0000000000000000000000000000000000000@@@@@@@@@@@@@@@@@@@@@@@@@@@000000000000000000000000000000000000',
  '000000000000000000000000000000000000@@@@@@@@@@@@@@@@@@@@@@@@@@@0000000000000000000000000000000000000',
  '0000000000000000DDDDDDD0000000000000@@@@@@@@@@@@@@@@@@@@@@@@@@@@0000000000000DDDDD000000000000000000',
  '000000000000000DDDDDDDD0000000000000@@@@@@@@@@@@@@@@@@@@@@@@@@@@000000000000DDDDDDDDD000000000000000',
  '00000000000000DDDDDDDDDD000000000000@@@@@@@@@@@@@@@@@@@@@@@@@@@@00000000000DDDDDDDDDDDD0000000000000',
  '0000000000000DDDDDDDDDDDD00000000000@@@@@@@@@@@@@@@@@@@@@@@@@@@@0000000000DDDDDDDDDDDDD0000000000000',
  '00000000000DDDDDDDDDDDDDDD0000000000@@@@@@@@@@@@@@@@@@@@@@@@@@@00000000000DDDDDDDDDDDDDD000000000000',
  '00000000000DDDDDDDDDDDDDDDD0000000000@@@@@@@@@@@@@@@@@@@@@@@@@@00000000000DDDDDDDDDDDDDDD00000000000',
  '00000000000DDDDDDDDDDDDDDDDDDDB@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@BDDDDDDDDDDDDDDDDDDD00000000000',
  '00000000000DDDDDDDDDDDDDDDDDDDB@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@BDDDDDDDDDDDDDDDDDDDD0000000000',
  '0000000000DDDDDDDDDDDDDDDDDDDDB@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@BDDDDDDDDDDDDDDDDDDDD0000000000',
  '0000000000DDDDDDDDDDDDDDDDDD000000000@@@@@@@@@@@@@@@@@@@@@@@@@@000000000DDDDDDDDDDDDDDDDDD0000000000',
  '0000000000DDDDDDDDDDDDDDDDDD0000000@@@@@@@@@@@@@@@@@@@@@@@@@@@@000000000DDDDDDDDDDDDDDDDDD0000000000',
  '0000000000DDDDDDDDDDDDDDDDDD00000000@@@@@@@@@@@@@@@@@@@@@@@@@@@0000000000DDDDDDDDDDDDDDDDD0000000000',
  '00000000000DDDDDDDDDDDDDDDD00000000@@@@@@@@@@@@@@@@@@@@@@@@@@@@@000000000DDDDDDDDDDDDDDDDD0000000000',
  '00000000000DDDDDDDDDDDDDDD00000000000@@@@@@@@@@@@@@@@@@@@@@@@@@0000000000DDDDDDDDDDDDDDDD00000000000',
  '000000000000DDDDDDDDDDDDDD0000000000@@@@@@@@@@@@@@@@@@@@@@@@@@@@0000000000DDDDDDDDDDDDDD000000000000',
  '000000000000DDDDDDDDDDDDDD0000000000@@@@@@@@@@@@@@@@@@@@@@@@@@@@00000000000DDDDDDDDDDDD0000000000000',
  '00000000000000DDDDDDDDDDD00000000000@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@0000000000DDDDDDDD0000000000000000',
  '000000000000000000000000000000000000@@@@@@@@@@@@@@@@@@@@@@@@@@@@@0000000000000DDD0000000000000000000',
  '000000000000000000000000000000000000@@@@@@@@@@@@@@@@@@@@@@@@@@@@000000000000000000000000000000000000',
  '00000000000000000000000000000000000000@@@@@@@@@@@@@@@@@@@@@@@@@0000000000000000000000000000000000000',
  '00000000000000000000000000000000000000000@@@@@@@@@@@@@@@@0000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000@@@@@@@@@@@0000000000000000000000000000000000000000000000',
  '00000000000000000000000000000000000000000000000>>>>>>00000000000000000000000000000000000000000000000',
  '00000000000000000000000000000000000000000000000<<<<<<00000000000000000000000000000000000000000000000',
  '00000000000000000000000000000000000000000000000<<<<<<000000000000000000000000000000:::00000000000000',
  '0000000<<0000<00000<00<00000<0000000000000000<<<<<<<<0000000000000000000000000000:::::::000000000000',
  '000<<<<<<<<<<<00000<<0<<<<<0<<0000000000000<<<<<<<<<<000000000000000000000000000::::::::000000000000',
  '000<<<<<<<<<<<<<<<<<000<<<<<00000000000000<<<<<<<<<<<<<<0000000000000000000000:::::::::::00000000000',
  '000<<<<<<<<<<<<<<<<<<<<<<<<<0000000000000<<<<<<<<<<<<<<<<<0000000000000000000:::::::::::::0000000000',
  '000<<<<<<<<<<<<<<<<<<<<<<<<<<00000000000<<<<<<<<<<<<<<<<<<<00000000000000000:::::::::::::::000000000',
  '000<<<<<<<<<<<<<<<<<<<<<<<<<<0000000000<<<<<<<<<<<<<<<<<<<<<0000000000000000::::::::::::::::00000000',
  '00<<<<<<<<<<<<<<<<<<<<<<<<<<<000000000<<<<<<<<<<<<<<<<<<<<<<<<0000000000000::::::::::::::::::0000000',
  '0000<<<<<<<<<<<<<<<<<<<<<<<<000000000<<<<<<<<<<<<<<<<<<<<<<<<<<000000000000::::::::::::::::::0000000',
  '000<0<<<<<<<<<<<<<<<<<<<<<<<00000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<0000000000::::::::::::::::::::000000',
  '00000<<<<<<<<<<<<<<<<<<<<<<<<0000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<000000000:::::::::::::::::::::00000',
  '000<0<<<<<<<<<<<<<<<<<<<<<<<<<000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<00000000:::::::::::::::::::::00000',
  '000<<<<<<<<<<<<<<<<<<<<<<<<<0000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<0000000:::::::::::::::::::::::0000',
  '000<<<<<<<<<<<<<<<<<<<<<<<<<0000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<0000000::::::::::::::::::::::::000',
  '000<<<<<<<<<<<<<<<<<<<<<<<<<<000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<0000000::::::::::::::::::::::::000',
  '000<<<<<<<<<<<<<<<<<<<<<<<<<000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<0000000::::::::::::::::::::::::000',
  '000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<====<<<<<<<<<<<<<<<<::::::::::::::::::::::::::::::00',
  '000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<====<<<<<<<<<<<<<<<<:::::::::::::::::::::::::::::000',
  '000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<====<<<<<<<<<<<<<<<<:::::::::::::::::::::::::::::000',
  '00<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<====<<<<<<<<<<<<<<<<:::::::::::::::::::::::::::::000',
  '000<<<<<<<<<<<<<<<<<<<<<<<<<000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<0000000::::::::::::::::::::::::::0',
  '0000<<<<<<<<<<<<<<<<<<<<<<<<0000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<0000000::::::::::::::::::::::::::0',
  '0000<<<<<<<<<<<<<<<<<<<<<<<<0000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<0000000::::::::::::::::::::::::::0',
  '000<<<<<<<<<<<<<<<<<<<<<<<<<<<000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<0000000:::::::::::::::::::::::0000',
  '000<<<<<<<<<<<<<<<<<<<<<<<<<<0000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<00000000:::::::::::::::::::::::0000',
  '00000<<<<<<<<<<<<<<<<<<<<<<<<0000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<00000000:::::::::::::::::::::::0000',
  '000<0<<<<<<<<<<<<<<<<<<<<<<<<0000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<000000000::::::::::::::::::::::00000',
  '0000<<<<<<<<<<<<<<<<<<<<<<<<<00000000<<<<<<<<<<<<<<<<<<<<<<<<<<0000000000::::::::::::::::::::::00000',
  '00<<<<<<<<<<<<<<<<<<<<<<<<<<<00000000<<<<<<<<<<<<<<<<<<<<<<<<<000000000000::::::::::::::::::::000000',
  '0000<<<<<<<<<<<<<<<<<<<<<<<<<<00000000<<<<<<<<<<<<<<<<<<<<<<<<0000000000000::::::::::::::::::0000000',
  '000<<<<<<<<<<<<<<<<<<<<<<<<<<000000000<<<<<<<<<<<<<<<<<<<<<<000000000000000:::::::::::::::::00000000',
  '00<<<<<<<<<<<<<<<<<<<<<<<<<<<00000000000<<<<<<<<<<<<<<<<<<<00000000000000000:::::::::::::::000000000',
  '000<<<<<<<<<<<<<<<<<<<<<<<<<0000000000000<<<<<<<<<<<<<00000000000000000000000:::::::::::::0000000000',
  '000<<<<<<<<00<<<<<<<<<<<<<<<<000000000000000<<<<<<<<<00000000000000000000000000:::0000:::00000000000',
  '00<<0<<<<0<<<<<<<<<<<0<<<<<<<<00000000000000000<<<<<<00000000000000000000000000000000000000000000000',
  '000<0000000000000000000<00000000000000000000000<<<<<<00000000000000000000000000000000000000000000000',
  '00000000000000000000000000000000000000000000000<<<<<<00000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000<<<<000000000000000000000000000000000000000000000000',
  '00000000000000000000000000000000000000000000000<<<<<<00000000000000000000000000000000000000000000000',
  '00000000000000000000000000000000000000000000000<<<<<<00000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000<<<<000000000000000000000000000888000000000000000000',
  '00000000000000000:::::::::000000000000000000000<<<<<<00000000000000000000000088888888000000000000000',
  '0000000000000000::::::::::::0000000000000000000<<<<<<00000000000000000000888888888888800000000000000',
  '00000000000000:::::::::::::::000000000000000000<<<<<<00000000000000000008888888888888880000000000000',
  '0000000000000:::::::::::::::::00000000000000000<<<<<<00000000000000000088888888888888880000000000000',
  '000000000000:::::::::::::::::::0000000000000000<<<<<<00000000000000000088888888888888880000000000000',
  '00000000000::::::::::::::::::::00000<<000000000<<<<<<<<0000000<<000000888888888888888880000000000000',
  '00000000000::::::::::::::::::::0000000<<<<<<<<<<<<<<<<<<<<<<<<<0000008888888888888888888000000000000',
  '0000000000::::::::::::::::::::00000000<<<<<<<<<<<<<<<<<<<<<<<<00000008888888888888888888800000000000',
  '0000000000::::::::::::::::::::00000000<<<<<<<<<<<<<<<<<<<<<<<<00000008888888888888888888800000000000',
  '0000000000::::::::::::::::::::000000<<<<<<<<<<<<<<<<<<<<<<<<<<<0000008888888888888888888800000000000',
  '0000000000:::::::::::::::::::::0000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<000088888888888888888888800000000000',
  '00000000000:::::::::::::::::::::::<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<:888888888888888888888800000000000',
  '000000000000::::::::::::::::::::::<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<:888888888888888888888800000000000',
  '000000000000::::::::::::::::::::::<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<:888888888888888888888800000000000',
  '00000000000:0::::::::::::::::0000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<<00000888888888888888888000000000000',
  '00000000000000:::::::::::::::0000000<<<<<<<<<<<<<<<<<<<<<<<<<<<<000000000888888888888880000000000000',
  '0000000000000000::::::::::::000000000<<<<<<<<<<<<<<<<<<<<<<<<<<0000000000088888888888000000000000000',
  '00000000000000000:::::::::00000000000<<<<<<<<<<<<<<<<<<<<<<<<<00000000000000888888880000000000000000',
  '0000000000000000000:::0000000000000000<<<<<<<<<<<<<<<<<<<<<<<<<0000000000000000888800000000000000000',
  '00000000000000000000000000000000000000<<<<<<<<<<<<<<<<<<<<<<<<00000000000000000888000000000000000000',
  '00000000000000000000000000000000000000<<<<<<<<<<<<<<<<<<<<<<<<00000000000000000888000000000000000000',
  '00000000000000000000000000000000000000<<<<<<<<<<<<<<<<<<<<<<<<00000000000000000888000000000000000000',
  '00000000000000000000000000000000000000<<<<<<<<<<<<<<<<<<<<<<<<00000000000000000888000000000000000000',
  '0000000000000000000000000000000000000000<<<<<<<<<<<<<<<<<<<<0000000000000000000000000000000000000000',
  '00000000000000000000000000000000000000000000000<<00000<000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000000<000000000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
];
/** Mitte */
const C = 50;
/** Altarinsel, Kloster und Schiff; Grabmal; Totengarten und Folterhof; Glutinsel; die beiden hohen Inseln im Norden */
const MID = 3,
  TOP = 4,
  LOW = 2.5,
  GLUT = 2,
  HIGH = 5;

const at = (x: number, z: number): string => MAP[z]?.[x] ?? '_';
/** Höhe des Bodens in der Zelle, in der dieser Punkt liegt (bei Treppen ihr Fuß) */
const ground = (x: number, z: number): number => (HEIGHTS[Math.floor(z)].charCodeAt(Math.floor(x)) - 48) / 4;

// ---------------------------------------------------------------- Farben

const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
/** Das Gold der Scheibe um das Loch, das kalte Blau des Schiffs, das Rosa der Kristalle */
const GOLD: RGB = [1, 0.76, 0.34],
  BLAU: RGB = [0.3, 0.5, 1],
  ROSA: RGB = [1, 0.36, 0.72];
/** Die acht Obelisken, von Ostsüdost im Uhrzeigersinn: jeder trägt die Farbe der Insel, auf die er zeigt */
const FARBEN: RGB[] = [ORANGE, AMBER, BLAU, LIME, CYAN, GHOST, GOLD, MAGENTA];
const obelisk = (k: number, r = 10.6): [number, number] => {
  const a = ((22.5 + 45 * k) / 180) * Math.PI;
  return [Math.floor(C + r * Math.cos(a)) + 0.5, Math.floor(C + r * Math.sin(a)) + 0.5];
};

// ---------------------------------------------------------------- Böden

/** Altarinsel: innen Obsidian, um den Runenring schwarzer Marmor, darin acht Strahlen aus goldgerahmten Platten – alles so blank, dass der Himmel darin steht */
const altarboden = (x: number, z: number): number => {
  const dx = x + 0.5 - C,
    dz = z + 0.5 - C;
  const d = Math.hypot(dx, dz);
  if (Math.min(Math.abs(dx), Math.abs(dz)) < 1 && d < 15.2) return Math.abs(dx) < 1 ? (dx < 0 ? T.KR_PATH_L : T.KR_PATH_R) : T.KR_HALL2;
  if (d < 7.4) return (x + z) & 1 ? T.KR_OBS : T.BH_CHOIR;
  if (d < 12.4) return (x + z) & 1 ? T.KH_MARBLE : h2(x, z) < 0.34 ? T.KH_MARBLE2 : T.KH_MARBLE;
  return d < 13.6 ? T.KR_HALL2 : h2(x + 3, z) < 0.5 ? T.KR_OBS : T.BH_CHOIR;
};
const flag = (x: number, z: number): number => T.BH_FLAG0 + Math.floor(h2(x + 5, z + 11) * 4);
const graves = (x: number, z: number): number => (h2(x * 3 + 7, z * 5 + 1) < 0.08 ? T.BH_GRAVE0 + Math.floor(h2(x, z + 3) * 3) : flag(x, z));
const earth = (x: number, z: number): number => {
  const r = h2(x + 3, z + 17);
  return T.BH_EARTH0 + (r < 0.12 ? 0 : r < 0.56 ? 1 : 2);
};
const water = (x: number, z: number): number => {
  const r = h2(x + 1, z + 7);
  return r < 0.12 ? T.BH_WATER2 : r < 0.24 ? T.BH_WATER3 : T.BH_WATER;
};
const asche = (x: number, z: number): number => {
  const r = h2(x + 9, z + 5);
  return r < 0.42 ? T.HELL_ASH : r < 0.84 ? T.HELL_ASH2 : T.HELL_ASH3;
};
/** Grabmal: goldgerahmte Platten im Wechsel mit Obsidian, in der Mitte der Läufer auf das Loch zu */
const halle = (x: number, z: number): number => ((x + z) & 1 ? T.KR_HALL2 : T.KR_OBS);
const laeufer = (x: number): number => (x === C - 1 ? T.KR_PATH_L : T.KR_PATH_R);
const terrasse = (x: number, z: number): number => (x === C - 1 || x === C ? laeufer(x) : h2(x + 5, z + 3) < 0.5 ? T.KH_TERR : T.KH_TERR2);
/** Kirchenschiff: schwarzer Marmor, in der Mitte ein zerschlissener Teppich */
const schiff = (x: number, z: number): number => {
  if (z < 95 && z > 78 && x >= C - 2 && x < C + 2 && h2(x * 3 + 1, z * 7) > 0.09) return x === C - 2 ? T.KH_RUG_L : x === C + 1 ? T.KH_RUG_R : T.KH_RUG;
  if (x < 38 || x > 61) return h2(x + 1, z + 5) < 0.5 ? T.KH_TERR : T.KH_TERR2;
  return (x + z) & 1 ? T.KH_MARBLE : T.BH_CHOIR;
};
/** Klosterhof: Platten, dazwischen ein Kreuz aus blankem Schiefer */
const hof = (x: number, z: number): number => (Math.abs(x + 0.5 - 16) < 1.1 || Math.abs(z + 0.5 - 50.5) < 1.6 ? ((x + z) & 1 ? T.BH_CHOIR : T.BH_CHOIR2) : graves(x, z));
const folter = (x: number, z: number): number => (h2(x * 5 + 1, z * 3 + 2) < 0.2 ? T.KE_BODEN : h2(x + 2, z + 9) < 0.12 ? T.HELL_SLAB2 : T.HELL_SLAB);
/** Kristallinsel: Obsidian, durch den violette Runen und kalte Tümpel brechen */
const kristall = (x: number, z: number): number => {
  const d = Math.hypot(x + 0.5 - 81, z + 0.5 - 17),
    r = h2(x * 7 + 1, z * 3 + 4);
  if (d > 6.6) return r < 0.5 ? T.KL_CAVE_FLOOR : r < 0.8 ? T.KL_CAVE_FLOOR2 : T.KL_CAVE_FLOOR3;
  return d > 3.9 && d < 5.2 ? T.KR_OBS_RUNE : r < 0.7 ? T.KR_OBS : T.KH_MARBLE;
};
const steg = (x: number, z: number): number => {
  if ((x === C - 1 || x === C) && z > 26) return laeufer(x);
  return h2(x + 5, z + 11) < 0.5 ? T.KH_WALK : T.KH_WALK2;
};

// ---------------------------------------------------------------- Fels

/** Fels unter den Inseln und um ihre Mauern: jede hat ihr Gestein. Wo Wasser oder Glut an den Rand läuft, stürzt sie in die Tiefe */
const fels = (x: number, z: number, dx = 0, dz = 0): number => {
  const c = at(x, z);
  if (dx || dz) {
    if (c === '~') return T.WATERFALL;
    if (c === 'L') return T.LAVAFALL;
  }
  const r = h2(x * 7 + 5, z * 11 + 3);
  if (x > 66 && z > 68) return r < 0.2 ? T.KL_GLUTROCK_VEIN : r < 0.6 ? T.KL_GLUTROCK : T.KL_GLUTROCK2;
  if (x > 66 && z < 30) return r < 0.34 ? T.KL_ROCK_VEIN_V : T.HELL_SPIRE;
  if (x < 32 && z > 30 && z < 70) return r < 0.14 ? T.KL_ROCK_VEIN : r < 0.6 ? T.KL_ROCK : T.KL_ROCK2;
  if (x < 32 && z < 30) return r < 0.5 ? T.TITAN_RUSS : T.HELL_SPIRE;
  return r < 0.1 ? T.KL_ROCK_VEIN_V : T.HELL_SPIRE;
};
/** Säulenstumpf: ein runder Schaft auf seinem Sockel, oben schief gebrochen */
const stumpf =
  (h: number, tex: number, top: number): Form =>
  (x, z, y, emit) => {
    const s = Math.floor(h2(x * 3 + 5, z * 7 + 1) * 9999);
    const l = h * (0.62 + 0.38 * h2(x, z + 9));
    body({ x: x + 0.5, y, z: z + 0.5, n: 4, seed: s, turn: Math.PI / 4, rings: [{ y: 0, r: 0.68, tex: T.KH_CAP }, { y: 0.25, r: 0.68, tex: T.KH_CAP, top: true }, { y: 0.25, r: 0.4, tex }] }, emit);
    body({ x: x + 0.5, y: y + 0.25, z: z + 0.5, n: 10, seed: s, slip: 0.16, rings: [{ y: 0, r: 0.42, tex }, { y: l, r: 0.36, tex: top, top: true }, { y: l - 0.12, r: 0, tex: top }] }, emit);
  };

// ---------------------------------------------------------------- Zellen

const HALL_H = 4,
  WALL_H = 5,
  CLOSTER_H = 3.5,
  TURM_H = 5,
  CRYPT = 2.5;
type Side = NonNullable<CellType['topTex']>;
const block = (h: number, side: Side, top: Side, more: Partial<CellType> = {}): CellType => ({ solid: true, height: h, ceil: 0, segs: [{ y0: 0, y1: h, tex: side }], topTex: top, ...more });
const open = (floorTex: CellType['floorTex'], riserTex: CellType['riserTex'] = T.KH_RISER): CellType => ({ solid: false, height: 0, ceil: 0, floorTex, riserTex });
const stairs = (dx: number, dz: number): CellType => ({ solid: false, height: 0, ceil: 0, floorTex: T.KH_STEP, riserTex: T.KH_RISER, stair: [dx, dz] });
const roofed = (floorTex: CellType['floorTex'], ceil: number, ceilTex: CellType['ceilTex'], over: number, lintel: Seg[]): CellType => ({ solid: false, height: 0, ceil, floorTex, ceilTex, over, lintel, riserTex: T.KH_RETAIN });
/** Mauer der Höhe h, je Schritt eine Lage */
const wall = (h: number, tex: (level: number) => Side): CellType => ({
  solid: true,
  height: h,
  ceil: 0,
  segs: Array.from({ length: Math.ceil(h) }, (_, y) => ({ y0: y, y1: Math.min(h, y + 1), tex: tex(y) })),
});

/** Grabmal: innen schwarz und golden, außen grauer Stein mit violett glimmenden Fenstern */
const grab = (level: number) => (x: number, z: number, dx: number, dz: number): number => {
  const c = at(x - dx, z - dz);
  if ('mreqdpK'.includes(c) && z > 4 && z < 22) return level === 0 ? T.KR_HALLW : level === 1 ? T.KR_HALLW2 : level === 2 ? T.KH_NAVE : T.KH_NAVE3;
  const a = dx ? z : x;
  if (level === WALL_H - 1) return T.KH_FRIES;
  if (a % 4 === 1) return T.KH_LISENE;
  return level === 1 || level === 3 ? (a % 4 === 3 ? T.KH_STOREY_LIT : T.KH_FACE) : h2(x + level, z) < 0.5 ? T.KH_FACE : T.KH_FACE2;
};
const SCHAFT: Seg[] = [
  { y0: 0, y1: 1, tex: T.KR_COL },
  { y0: 1, y1: 2, tex: T.KR_SHAFT },
  { y0: 2, y1: 3, tex: T.KR_SHAFT },
  { y0: 3, y1: 4, tex: T.KR_CAPITAL },
];
/** Beinkloster */
const bein = (level: number) => (x: number, z: number): number => {
  const r = h2(x * 7 + 3 + level * 13, z * 3 + 5);
  if (level === 3) return T.BH_FRIES;
  if ((x + z) % 4 === 0) return T.BH_LISENE;
  return level === 0 ? (r < 0.3 ? T.BH_BLIND : r < 0.5 ? T.BH_LOCULI : T.BH_FACE) : r < 0.2 ? T.BH_LOCULI2 : r < 0.32 ? T.KE_KETTEN : T.BH_FACE;
};
const turm = (level: number) => (x: number, z: number): number => (level === TURM_H - 1 ? T.BH_FRIESF : level === 0 ? T.BH_SKULLS0 + Math.floor(h2(x, z) * 3) : level === 1 ? T.TE_SCHAEDEL : (x + z) & 1 ? T.BH_FACE : T.BH_LOCULI);
const BOGEN: Seg[] = [
  { y0: CEIL_H, y1: CEIL_H + 0.5, tex: T.BH_PIER2 },
  { y0: CEIL_H + 0.5, y1: CLOSTER_H - 0.5, tex: T.BH_FACE },
  { y0: CLOSTER_H - 0.5, y1: CLOSTER_H, tex: T.BH_FRIES },
];
/** Gruft im Garten */
const gruft = (level: number) => (x: number, z: number, dx: number): number => {
  const r = h2(x * 5 + 1, z * 3 + 7 + level);
  if (at(x - dx, z) === 's') return level === 0 ? (r < 0.4 ? T.KH_NICHE : T.KH_NAVE2) : T.KH_NAVE2;
  return level === 3 ? T.KH_FRIES : level === 1 && (x + z) % 3 === 0 ? T.KH_STOREY_LIT : level === 0 && r < 0.3 ? T.KH_BLIND : r < 0.6 ? T.KH_FACE : T.KH_FACE2;
};
const schuppen = (level: number) => (x: number, z: number): number => {
  const r = h2(x * 7 + 3 + level * 13, z * 3 + 5);
  return level === 0 ? (r < 0.24 ? T.BH_HAKEN : T.SM_WAND) : r < 0.3 ? T.SM_ROHR : T.SM_WAND;
};
/** Mauerreste: die Schauseite einer Kirche, von der nur noch Stücke stehen */
const ruine = (level: number) => (x: number, z: number): number => {
  const r = h2(x * 7 + 1, z * 5 + 3 + level);
  return level === 0 ? (r < 0.5 ? T.KH_FACE : T.KH_FACE2) : level === 1 ? (r < 0.45 ? T.KH_BLIND : T.KH_FACE2) : T.KH_STOREY;
};

const CELLS: Record<string, CellType> = {
  _: { solid: false, height: 0, ceil: 0, abyss: true },
  // ---- Altarinsel
  '.': open(altarboden, T.KH_FRIES),
  ':': open(T.KR_OBS_RUNE),
  y: open(T.KH_MARBLE2),
  B: block(0.5, T.ALTAR, T.ALTARTOP),
  O: block(3, T.TOWN_OBELISK2, T.TOWN_OBELISK, { form: splitter(3.4, (x, z, k) => (k === 1 ? T.TOWN_OBELISK2 : h2(x, z + k) < 0.5 ? T.KL_MENHIR : T.TOWN_OBELISK)) }),
  R: wall(3, ruine),
  Q: block(1, (x, z) => (h2(x, z) < 0.5 ? T.KH_FACE : T.KH_FACE2), T.KH_CAP),
  p: open(T.KR_OBS_RUNE),
  // ---- Brücken
  '=': open(steg, T.KH_RETAIN),
  '^': stairs(0, -1),
  '<': stairs(-1, 0),
  '>': stairs(1, 0),
  b: block(0.5, T.KH_BALU, T.KH_CAP, { footTex: T.KH_RETAIN }),
  // ---- Grabmal
  t: open(terrasse, T.KH_RETAIN),
  '#': wall(WALL_H, grab),
  m: roofed(halle, HALL_H, T.KH_VAULT, WALL_H, [{ y0: HALL_H, y1: WALL_H, tex: T.KH_FRIES }]),
  r: roofed(laeufer, HALL_H, T.KH_VAULT, WALL_H, [{ y0: HALL_H, y1: WALL_H, tex: T.KH_FRIES }]),
  K: { solid: true, height: HALL_H, ceil: 0, segs: SCHAFT },
  A: { solid: true, height: WALL_H, ceil: 0, segs: [...SCHAFT, { y0: HALL_H, y1: WALL_H, tex: T.KH_FRIES }] },
  d: roofed((x) => (x === C - 1 || x === C ? laeufer(x) : T.KR_OBS), 3, T.KR_COFFER, WALL_H, [{ y0: 3, y1: 4, tex: T.KH_CAPITAL }, { y0: 4, y1: WALL_H, tex: T.KH_FRIES }]),
  q: block(0.75, T.KR_FRIES, T.KR_HALL2, { roofTex: T.KH_VAULT }),
  // (Türen gibt es im Grabmal, im Kloster, in der Gruft und im Schuppen)
  e: roofed((x, z) => (z < 30 ? T.KR_OBS : flag(x, z)), 2, T.KE_DECKE, CLOSTER_H, [{ y0: 2, y1: 2.5, tex: T.KE_PFEILER_TOP }, { y0: 2.5, y1: CLOSTER_H, tex: (x, z) => (z < 30 ? T.KH_FACE : x > 60 ? T.KH_FACE2 : z > 70 ? T.SM_WAND : T.BH_FACE) }]),
  // ---- Beinkloster
  '%': wall(CLOSTER_H, bein),
  k: roofed(graves, CEIL_H + 0.5, T.BH_VAULT, CLOSTER_H, [{ y0: CEIL_H + 0.5, y1: CLOSTER_H, tex: T.BH_FACE }]),
  ',': roofed(flag, CEIL_H, T.KE_DECKE, CLOSTER_H, BOGEN),
  P: { solid: true, height: CLOSTER_H, ceil: 0, segs: [{ y0: 0, y1: 1, tex: T.BH_PIER0 }, { y0: 1, y1: CEIL_H, tex: T.BH_PIER1 }, ...BOGEN] },
  c: open(hof, T.BH_RISER),
  H: wall(TURM_H, turm),
  h: roofed((x, z) => (h2(x, z) < 0.4 ? T.KE_BODEN : flag(x, z)), CRYPT, T.BH_VAULT, TURM_H, [{ y0: CRYPT, y1: TURM_H, tex: T.TE_SCHAEDEL }]),
  // ---- Totengarten
  l: open(earth, T.BH_EARTH0 + 1),
  '~': open(water, T.WATERFALL),
  S: wall(4, gruft),
  s: roofed((x, z) => ((x + z) & 1 ? T.KH_MARBLE : T.KH_MARBLE2), CRYPT, T.KH_VAULT, 4, [{ y0: CRYPT, y1: 4, tex: T.KH_FACE }]),
  w: block(0.75, T.KH_SOCKEL, T.KH_CAP),
  T: block(0.25, T.BH_EARTH0 + 1, T.BH_EARTH0 + 1),
  // ---- Kirchenschiff
  n: open(schiff, T.KH_RETAIN),
  N: block(2, T.KH_COL, T.KH_CAP, { form: stumpf(2, T.KH_COL, T.KH_CAP) }),
  // ---- Folterhof
  i: open(folter, T.HELL_SLAB),
  I: wall(CLOSTER_H, schuppen),
  j: roofed(T.SM_BODEN, CRYPT, T.SM_DECKE, CLOSTER_H, [{ y0: CRYPT, y1: CLOSTER_H, tex: T.SM_WAND }]),
  // ---- Glutinsel
  a: open(asche, T.HELL_ROCK),
  L: { solid: false, height: 0, ceil: 0, floorTex: T.LAVA, lava: true, riserTex: T.LAVAFALL },
  V: block(3, T.HELL_SPIRE2, T.HELL_SPIRE_TOP, { form: splitter(3.4, (_x, _z, k) => (k === 1 ? T.HELL_SPIRE2 : T.HELL_SPIRE)) }),
  Z: block(1, T.HELL_ROCK, T.HELL_ROCK, { form: felsbrocken((x, z) => (h2(x, z) < 0.3 ? T.HELL_VEIN : T.HELL_ROCK2)) }),
  // ---- Titaneninsel
  o: open(earth, T.BH_EARTH0 + 1),
  U: wall(3, (y) => (y === 2 ? T.PY_FRIES : T.TE_SCHAEDEL)),
  W: block(1, T.TITAN_BEIN, T.TITAN_BEIN, { form: felsbrocken(() => T.TITAN_BEIN) }),
  // ---- Kristallinsel
  x: open(kristall, T.KL_ROCK_VEIN_V),
  Y: block(3, T.KL_ROCK_VEIN_V, T.KL_MOONSTONE, { form: splitter(3, (x, _z, k) => (k === 0 ? T.KL_ROCK_VEIN_V : x & 1 ? T.KL_MENHIR2 : T.KL_MOONSTONE)) }),
  X: block(5, T.KL_MOONSTONE, T.KL_MOONSTONE, { form: splitter(5.6, (_x, _z, k) => (k === 2 ? T.KL_MOONSTONE2 : k & 1 ? T.KL_ROCK_VEIN_V : T.KL_MOONSTONE)) }),
  // ---- Felsnadeln, aus denen die Mauern wachsen
  F: block(3, fels, fels, { form: (x, z, y, emit) => splitter(1.6 + 3 * h2(x * 3 + 1, z * 5 + 2), (a, b) => fels(a, b))(x, z, y, emit) }),
};

// ---------------------------------------------------------------- Wurfkreise

const LEAPS: LeapDef[] = (
  [
    [41, 41, 22.5, 20.9, GHOST],
    [25, 22, 42.5, 42.8, GHOST],
    [59, 41, 76.1, 19.8, ROSA],
    [75, 22, 57.5, 42.8, ROSA],
    [41, 59, 25.5, 77.9, LIME],
    [27, 76, 42.5, 57.1, LIME],
    [59, 59, 74.5, 78.9, AMBER],
    [73, 77, 57.5, 57.1, AMBER],
    [16, 43, 18.2, 20.6, GHOST],
    [18, 23, 15.8, 45.4, GHOST],
    [16, 58, 21.7, 77.3, LIME],
    [21, 75, 14.7, 55.9, LIME],
    [88, 37, 82.8, 20.5, ROSA],
    [83, 23, 88.8, 39.3, ROSA],
    [85, 64, 80.2, 77.3, AMBER],
    [81, 75, 85.8, 61.7, AMBER],
  ] as [number, number, number, number, RGB][]
).map(([x, z, tx, tz, col]) => ({ x, z, tx, tz, col }));

// ---------------------------------------------------------------- Licht

/** Unsichtbare Lichtquelle */
const shine = (x: number, y: number, z: number, radius: number, col: RGB, k: number): LightDef => ({ x, y, z, radius, col: dim(col, k), sprite: '', sx: x, sy: 0, sz: z, phase: x * 1.7 + z });
const lamp = (x: number, y: number, z: number, col: RGB, k = 0.8): LightDef => ({ x, y: y - 0.5, z, radius: 5.2, col: dim(col, k), sprite: 'lamp', sx: x, sy: y - 14 / 32, sz: z, phase: x + z });
const seele = (x: number, y: number, z: number, col: RGB, k = 1): LightDef => ({ x, y: y + 0.4, z, radius: 5, col: dim(col, k), sprite: 'hseele', sx: x, sy: y, sz: z, phase: x + z });

function lights(): LightDef[] {
  const L: LightDef[] = [];
  const f = (x: number, z: number, dx: number, dz: number, kind: 'm' | 'c' | 'o' | 'g' | 'v', y: number): void => void L.push(torch(x, z, dx, dz, kind, y));
  // ---- Altarinsel: der Kristall, die acht Obelisken, an den Mauerresten Fackeln
  L.push({ x: C, y: MID + 1.9, z: C, radius: 11, col: VIOLET, sprite: 'crystal', sx: C, sy: MID + 0.97, sz: C, phase: 0 });
  for (const [k, col] of FARBEN.entries()) {
    const [x, z] = obelisk(k, 9.4);
    L.push({ ...shine(x, MID + 1.3, z, 7.5, col, 1.5), far: k % 2 === 0 });
  }
  // ---- Brücken: Seelenlichter auf den Brüstungen
  for (const [x, z, col] of [
    [47.5, 28.5, GOLD],
    [52.5, 28.5, GOLD],
    [47.5, 34.5, GHOST],
    [52.5, 34.5, ROSA],
    [47.5, 67.5, BLAU],
    [52.5, 67.5, VIOLET],
    [47.5, 73.5, CYAN],
    [52.5, 73.5, ROSA],
    [30.5, 48.5, CYAN],
    [30.5, 51.5, GHOST],
    [70.5, 48.5, MAGENTA],
    [70.5, 51.5, VIOLET],
  ] as [number, number, RGB][]) {
    L.push(seele(x, ground(x, z) + 0.5, z, col));
  }
  // ---- Grabmal: Gold; durch die offene Rückwand fällt das Licht der Scheibe
  for (const z of [7.5, 11.5, 15.5]) L.push(shine(45.5, TOP + 2.4, z + 1, 5.5, GOLD, 0.55), shine(54.5, TOP + 2.4, z + 1, 5.5, GOLD, 0.55));
  L.push(shine(C, TOP + 1.8, 13, 8, GOLD, 1.15), shine(C, TOP + 2.6, 18.5, 7, AMBER, 0.8));
  for (const s of [0, 1]) {
    const m = (x: number): number => (s ? 100 - x : x);
    f(m(42), 11.5, s ? -1 : 1, 0, 'v', TOP + 0.95);
    f(m(42), 16.5, s ? -1 : 1, 0, 'o', TOP + 0.95);
    f(m(47), 22, 0, 1, 'o', TOP + 0.95);
    f(m(42), 22, 0, 1, 'v', TOP + 0.95);
    L.push(lamp(m(39.5), TOP + HALL_H, 8.5, VIOLET, 1), lamp(m(39.5), TOP + HALL_H, 18, GOLD, 0.8));
  }
  // ---- Beinkloster: Türkis und Totengrün, im Turm fast nichts
  for (const [x, z, dx, dz, k] of [
    [5, 46.5, 1, 0, 'g'],
    [5, 54.5, 1, 0, 'c'],
    [15.5, 36, 0, 1, 'c'],
    [24.5, 36, 0, 1, 'g'],
    [15.5, 65, 0, -1, 'g'],
    [7.5, 65, 0, -1, 'c'],
    [27, 41.5, -1, 0, 'g'],
    [27, 59.5, -1, 0, 'c'],
    [12, 52.5, -1, 0, 'c'],
    [20, 47.5, 1, 0, 'g'],
    [15.5, 47, 0, -1, 'c'],
    [15.5, 55, 0, 1, 'g'],
  ] as [number, number, number, number, 'c' | 'g'][]) {
    f(x, z, dx, dz, k, MID + 0.86);
  }
  L.push(shine(14, MID + 1.4, 49.2, 4.6, GHOST, 0.8), shine(17.4, MID + 1.4, 52.2, 4.6, CYAN, 0.7));
  // ---- Totengarten: Violett und Magenta, das Wasser leuchtet von unten
  L.push(shine(88.5, LOW + 0.7, 50.5, 7, CYAN, 0.75), shine(92, LOW + 0.6, 53.5, 7, [0.24, 0.5, 1], 1), shine(87.5, LOW + 0.7, 57.5, 6, CYAN, 0.55));
  f(79.5, 38, 0, -1, 'm', LOW + 0.86);
  f(77.5, 45, 0, 1, 'v', LOW + 0.86);
  f(82.5, 45, 0, 1, 'm', LOW + 0.86);
  f(84, 40, 1, 0, 'v', LOW + 0.86);
  L.push(lamp(79.5, LOW + CRYPT, 41.5, MAGENTA, 1.1), seele(76.5, LOW + 0.75, 49.5, MAGENTA), seele(78.5, LOW + 0.75, 57.5, VIOLET), seele(82.5, LOW + 0.75, 61.5, ROSA), seele(82.5, LOW + 0.75, 55.5, MAGENTA));
  L.push(shine(80.5, LOW + 1.6, 48.5, 6, MAGENTA, 0.8), shine(93, LOW + 1.6, 60, 5.5, MAGENTA, 0.8), shine(92, LOW + 1.6, 42.5, 5.5, VIOLET, 0.9));
  // ---- Kirchenschiff: kaltes Blau, eine Handvoll violetter Flammen
  for (const [x, z, dx, dz, k] of [
    [39, 80.5, 1, 0, 'c'],
    [61, 80.5, -1, 0, 'v'],
    [39, 91.5, 1, 0, 'v'],
    [61, 91.5, -1, 0, 'c'],
    [46.5, 96, 0, -1, 'v'],
    [53.5, 96, 0, -1, 'c'],
  ] as [number, number, number, number, 'c' | 'v'][]) {
    f(x, z, dx, dz, k, MID + 0.86);
  }
  L.push(shine(42, MID + 1.3, 87, 6, BLAU, 1), shine(58, MID + 1.3, 87, 6, BLAU, 1), shine(C, MID + 1.3, 81, 7, BLAU, 0.8));
  // ---- Folterhof: Schwefelgrün, Pech im Schuppen
  f(19, 83.5, 1, 0, 'g', LOW + 0.86);
  f(17, 79, 0, -1, 'o', LOW + 0.86);
  f(15.5, 80, 0, 1, 'o', LOW + 0.86);
  L.push(shine(22, LOW + 1.2, 80, 6, LIME, 0.85), shine(26, LOW + 1.2, 88, 6, LIME, 0.7), shine(18, LOW + 1.2, 89, 5, AMBER, 0.7));
  // ---- Glutinsel: die Glut selbst, dazu zwei Seelen im falschen Licht
  L.push(shine(80, GLUT + 0.9, 82.5, 9, ORANGE, 1.2), shine(80, GLUT + 0.8, 89, 7, ORANGE, 1.1), shine(74.5, GLUT + 1, 80, 5.5, ROSA, 0.7), shine(85.5, GLUT + 1, 83.5, 5.5, AMBER, 0.8));
  // ---- Titaneninsel: fahles Grün zwischen den Rippen
  L.push(shine(18, HIGH + 1, 17.5, 7, GHOST, 1), shine(24, HIGH + 1, 13, 5.5, LIME, 0.7), shine(14, HIGH + 1, 11, 5.5, CYAN, 0.7), seele(23.5, HIGH + 1, 19.5, GHOST), seele(13.5, HIGH + 1, 20.5, LIME));
  // ---- Kristallinsel: Rosa, Violett, Blau
  L.push({ ...shine(80.6, HIGH + 2.4, 17.8, 9, ROSA, 1.3), far: true }, shine(85, HIGH + 1.2, 19.5, 5.5, VIOLET, 1.1), shine(76.5, HIGH + 1.2, 18.5, 5.5, BLAU, 1.1), shine(83.5, HIGH + 1.2, 13, 5.5, MAGENTA, 1), shine(78.4, HIGH + 1.2, 13.4, 5.5, CYAN, 0.9));
  return L;
}

/** Festes Licht: was an Mauern und Boden hängen bleibt */
function fixed(): FixedLight[] {
  const L: FixedLight[] = [];
  const pool = (x: number, y: number, z: number, radius: number, col: RGB, k: number): void => void L.push({ x, y, z, radius, col: dim(col, k) });
  const spot = (x: number, y: number, z: number, dx: number, dy: number, dz: number, cone: number, radius: number, col: RGB, k: number): void => {
    const l = Math.hypot(dx, dy, dz);
    L.push({ x, y, z, radius, col: dim(col, k), dir: [dx / l, dy / l, dz / l], cone });
  };
  // das Grabmal von außen: Strahler von der Terrasse an die Schauseite, Gold in der Mitte, Violett an den Seiten
  for (const s of [-1, 1]) {
    spot(C + s * 4.5, TOP + 0.2, 25.2, 0, 1, -0.9, 1.05, 10, GOLD, 1.5);
    spot(C + s * 9, TOP + 0.2, 25, 0, 1, -0.8, 1.05, 9, VIOLET, 1.5);
    spot(C + s * 12.6, TOP + 0.2, 24.6, 0, 1, -0.8, 1.05, 8, MAGENTA, 1.1);
    // der Schein der Scheibe fällt zwischen den Pfeilern herein
    for (const x of [2.5, 5.5, 8.5]) spot(C + s * x, TOP + 2.2, 4.6, 0, -0.5, 1, 0.7, 8, GOLD, 1);
    pool(C + s * 10.6, TOP + 1.6, 9.5, 6, VIOLET, 0.7);
    pool(C + s * 10.6, TOP + 1.6, 17, 6, GOLD, 0.6);
  }
  spot(C, TOP + 2.2, 4.6, 0, -0.5, 1, 0.8, 11, GOLD, 1.4);
  // durch das Portal fällt Licht die Treppe hinab
  spot(C, TOP + 2.2, 20.4, 0, -0.45, 1, 0.7, 12, AMBER, 1.3);
  // Altarinsel: die Farben der Obelisken liegen in weiten Lachen auf dem schwarzen Stein
  for (const [k, col] of FARBEN.entries()) {
    const [x, z] = obelisk(k, 13);
    pool(x, MID + 1.2, z, 7, col, 0.65);
  }
  // Kreuzgang
  for (const z of [38, 44, 50, 56, 62]) pool(6.2, MID + 1.4, z, 6, z % 12 === 2 ? GHOST : CYAN, 0.55), pool(25.4, MID + 1.4, z, 6, z % 12 === 2 ? CYAN : GHOST, 0.55);
  for (const x of [12, 19.5]) pool(x, MID + 1.4, 37.4, 6, GHOST, 0.5), pool(x, MID + 1.4, 63.4, 6, CYAN, 0.5);
  for (const [x, z] of [[10.5, 43], [21, 43], [10.5, 58], [21, 58]]) pool(x, MID + 1.2, z, 6, CYAN, 0.45);
  // Garten
  for (const [x, z, col] of [[77, 52, MAGENTA], [83, 59, VIOLET], [88, 42, VIOLET], [94, 48, ROSA], [79, 36, MAGENTA], [86, 63, MAGENTA], [80, 41.5, MAGENTA]] as [number, number, RGB][]) pool(x, LOW + 1.3, z, 7, col, 0.55);
  // Schiff
  for (const s of [-1, 1]) for (const z of [81, 87, 93]) pool(C + s * 8, MID + 1.4, z, 7, s < 0 ? BLAU : VIOLET, 0.6);
  pool(C - 13, MID + 1.2, 87, 6, CYAN, 0.6), pool(C + 13, MID + 1.2, 87, 6, ROSA, 0.6);
  // Folterhof, Glut, die hohen Inseln
  pool(21, LOW + 1.3, 76, 7, LIME, 0.6), pool(27, LOW + 1.3, 83, 7, GHOST, 0.5), pool(15.5, LOW + 1.4, 83, 5, AMBER, 0.8), pool(21, LOW + 1.3, 88, 7, LIME, 0.5);
  for (const [x, z] of [[74, 76], [84, 76], [86, 88], [73, 88]]) pool(x, GLUT + 1.2, z, 7, ORANGE, 0.55);
  pool(17, HIGH + 1.4, 12, 7, GHOST, 0.6), pool(21, HIGH + 1.4, 20, 7, CYAN, 0.45);
  pool(81, HIGH + 1.4, 11, 7, BLAU, 0.6), pool(86, HIGH + 1.4, 16, 6, ROSA, 0.6), pool(76, HIGH + 1.4, 20, 7, VIOLET, 0.6);
  return L;
}

// ---------------------------------------------------------------- Irrsterne

/** Trümmer der Sonne kreisen um den Altar: jeder ein Licht in seiner Farbe, das im blanken Boden mitläuft */
const STARS: StarDef[] = [
  { x: C, z: C, r: 6, y: MID + 2.6, col: GOLD, turn: 0.32, phase: 0, bob: 0.5 },
  { x: C, z: C, r: 6, y: MID + 3.1, col: CYAN, turn: 0.32, phase: 2.09, bob: 0.5 },
  { x: C, z: C, r: 6, y: MID + 2.8, col: MAGENTA, turn: 0.32, phase: 4.19, bob: 0.5 },
  { x: C, z: C, r: 12.6, y: MID + 3.6, col: BLAU, turn: -0.17, phase: 0.6, bob: 0.9 },
  { x: C, z: C, r: 12.6, y: MID + 4, col: LIME, turn: -0.17, phase: 2.17, bob: 0.9 },
  { x: C, z: C, r: 12.6, y: MID + 3.7, col: ORANGE, turn: -0.17, phase: 3.74, bob: 0.9 },
  { x: C, z: C, r: 12.6, y: MID + 4.1, col: VIOLET, turn: -0.17, phase: 5.31, bob: 0.9 },
];

// ---------------------------------------------------------------- Kulisse

/** Richtungen für Bilder an der Wand (PropDef.face): wohin sie schauen */
const SOUTH: [number, number] = [1, 0],
  NORTH: [number, number] = [-1, 0],
  EAST: [number, number] = [0, -1],
  WEST: [number, number] = [0, 1];
/** Größe eines Sprites in Schritten: 32 Pixel sind einer */
const px = (n: number): number => n / 32;

function props(): PropDef[] {
  const P: PropDef[] = [];
  /** steht frei und dreht sich zur Kamera */
  const put = (sprite: string, x: number, y: number, z: number, w: number, more: Partial<PropDef> = {}): void => void P.push({ sprite, x, y, z, w: px(w), ...more });
  /** ... auf dem Boden der Zelle (dy darüber, etwa auf einem Block) */
  const on = (sprite: string, x: number, z: number, w: number, dy = 0, more: Partial<PropDef> = {}): void => put(sprite, x, ground(x, z) + dy, z, w, more);
  /** hängt flach an einer Wand */
  const flat = (sprite: string, x: number, y: number, z: number, w: number, face: [number, number], more: Partial<PropDef> = {}): void => void P.push({ sprite, x, y, z, w: px(w), face, ...more });
  const far = { far: true };
  const hang = { hang: true };
  const kerzen = { frames: 3, rate: 8 };
  const feuer = { frames: 4, rate: 9 };

  // ---- Altarinsel: am Fuß der Obelisken Kristall in ihrer Farbe; Räder und Galgen am Rand, dazwischen liegt, wer hier geopfert wurde
  for (const [k, col] of FARBEN.entries()) {
    const [x, z] = obelisk(k);
    const a = Math.atan2(z - C, x - C);
    put('klkristall' + (k & 1), x - Math.cos(a) * 0.9 + Math.sin(a) * 0.5, MID, z - Math.sin(a) * 0.9 - Math.cos(a) * 0.5, 38, { tint: [0.35 + col[0], 0.35 + col[1], 0.35 + col[2]], glow: 0.55 });
  }
  for (const [s, x, z, w, more] of [
    ['hrad', 36.6, 46.4, 60, far],
    ['hrad', 63.4, 53.6, 60, far],
    ['hgalgen', 40.4, 62.4, 84, far],
    ['hgalgen', 60.6, 62.2, 84, far],
    ['hkreuz', 43.4, 36.2, 46, far],
    ['hkreuz', 56.6, 36.2, 46, far],
    ['hpfahl0', 37.4, 54.6, 16, far],
    ['hpfahl0', 38.2, 56, 16, far],
    ['hpfahl0', 62.4, 45.2, 16, far],
    ['hpfahl0', 61.6, 43.8, 16, far],
    ['hleiche0', 45.4, 57.2, 42, {}],
    ['hleiche1', 55.6, 43.4, 32, {}],
    ['hleiche0', 57.8, 55.8, 42, {}],
    ['hrest0', 42.6, 46.6, 40, {}],
    ['hrest0', 52.6, 59.6, 40, {}],
    ['hgerippe', 38.7, 50.4, 26, {}],
    ['hhalb0', 45.7, 39.4, 40, {}],
    ['hhalb0', 54.4, 60.6, 40, {}],
  ] as [string, number, number, number, Partial<PropDef>][]) {
    on(s, x, z, w, 0, more);
  }

  // ---- Terrasse und Grabmal: tote Könige, die der Sonne nachgestorben sind
  for (const s of [-1, 1]) {
    const m = (x: number): number => C + s * (C - x);
    put('kr_waechter', m(46.4), TOP, 23, 74, { tint: [1, 0.9, 0.7] });
    put('kr_kalt', m(44.6), TOP, 24.4, 42, { ...feuer, phase: s });
    put('kh_engel', m(39.4), TOP, 23.4, 84);
    flat('kh_banner', m(45), TOP + 3.7, 22.05, 38, SOUTH, { ...hang, ...feuer, rate: 3, phase: s, wind: true, tint: [0.9, 0.7, 1] });
    put('hkaefig', m(41), TOP + 4.8, 22.5, 24, { ...hang, ...far });
    put('kh_fiale', m(37.5), TOP + WALL_H, 21.5, 24, far);
    put('kh_fiale', m(47.5), TOP + WALL_H, 21.5, 24, far);
    put('kr_koenig1', m(43.4), TOP, 7.6, 92);
    put('kr_becken', m(47.3), TOP, 8.6, 40, { ...feuer, phase: s });
    put('kr_becken', m(47.3), TOP, 16.6, 40, { ...feuer, phase: s + 2 });
    put('kr_ampelh', m(46.6), TOP + HALL_H, 10.5, 24, { ...hang, frames: 4, rate: 4, phase: s });
    on('hjungfer1', m(38.5), 12.6, 38);
    on('hgerippe', m(38.4), 7.4, 26);
    on('hrest0', m(39.6), 16.4, 40);
    on('kr_urne0', m(40.4), 10.8, 26);
    on('hleiche0', m(43.8), 18.8, 42);
    on('hgerippe', m(42), 3.6, 26);
  }
  put('kr_liegend', C, TOP + 0.75, 13, 100);
  put('kh_luester', C, TOP + HALL_H, 9.4, 84, { ...hang, ...kerzen });
  put('kh_luester', C, TOP + HALL_H, 17, 84, { ...hang, ...kerzen, phase: 1 });
  flat('kh_rosette', C, TOP + 3.05, 22.06, 58, SOUTH, { glow: 0.5, tint: [1, 0.86, 0.6] });

  // ---- Beinkloster
  for (const [x, z, w] of [[13.5, 43.4, 104], [20.6, 57.6, 104]]) on('htot0', x, z, w);
  on('bh_pyramide', 10.6, 42.2, 58, 0, { ...kerzen });
  on('bh_pyramide', 21, 45, 58, 0, { ...kerzen, phase: 1 });
  on('bh_pyramide', 10.6, 57.6, 58, 0, { ...kerzen, phase: 2 });
  on('hgalgen', 20.6, 42.2, 74);
  on('hrad', 10.8, 45.6, 56);
  for (const [k, x, z] of [[0, 12.4, 41], [1, 18.8, 41.2], [0, 21.6, 48.6], [0, 10, 52.4], [1, 14, 59.6], [0, 19.4, 60]]) on('bh_grab' + k, x, z, 32);
  for (const [x, z] of [[8.9, 41.2], [22.2, 53], [12.8, 60.2]]) on('hhand0', x, z, 17);
  for (const [x, z] of [[10, 37.4], [20.4, 37.4], [6.4, 49], [6.4, 60.6], [25.6, 44.4], [25.6, 57.4], [12.4, 63.6], [21, 63.6]]) put('hkette', x, MID + CEIL_H + 0.5, z, 8, hang);
  on('hgerippe', 5.7, 40, 26);
  on('hgerippe', 26.3, 54.6, 26);
  on('hrest0', 25.5, 38.2, 40);
  on('hleiche1', 6.4, 63.4, 32);
  on('hrest0', 18, 37.2, 40);
  on('hjungfer1', 5.8, 52.6, 38);
  on('hjungfer1', 26.3, 62, 38);
  for (const [x, z] of [[5.6, 36.6], [25.7, 63.9], [13.4, 50.5], [18, 48.6], [17.6, 53.6]]) on('bh_lichtb', x, z, 46, 0, { ...kerzen, phase: x });
  on('hstuhl', 14, 52.6, 32);
  put('hkaefig', 17.6, MID + CRYPT, 51, 22, hang);
  put('hkette', 14.6, MID + CRYPT, 49, 8, hang);

  // ---- Totengarten: kahle und magentafarbene Bäume, Gräber, was aus ihnen greift
  for (const [s, x, z, w] of [
    ['kh_baum1', 75.5, 54.5, 124],
    ['htot0', 80.5, 48.5, 108],
    ['kh_baum1', 92.5, 42.5, 128],
    ['kh_baum1', 93.5, 60.5, 124],
    ['htot0', 78.5, 63.5, 108],
    ['kh_baum1', 86.5, 45.5, 122],
  ] as [string, number, number, number][]) {
    on(s, x, z, w, 0.22, far);
  }
  for (const [k, x, z] of [[0, 76, 47], [2, 78.4, 52.2], [2, 77.4, 59.6], [3, 80, 59.4], [2, 84.6, 47.4], [0, 88.4, 40.2], [2, 91.4, 38.8], [0, 85.8, 60.4], [3, 88.6, 62], [0, 94.2, 45.6], [0, 90.6, 64], [2, 74.2, 58]]) on('kh_grab' + k, x, z, k === 3 ? 34 : 28);
  on('kh_engel', 90.4, 46.6, 88);
  on('kh_moench0', 81.4, 53, 40);
  on('kh_moench0', 81.2, 54.6, 40);
  on('hgalgen', 83.4, 35.4, 86, 0, far);
  on('hrad', 74.6, 45.4, 56);
  for (const [x, z] of [[76.8, 53.6], [87, 43], [84.4, 62.4], [92.6, 47.6]]) on('hhand0', x, z, 17);
  for (const [x, z] of [[79.4, 55.6], [83.6, 58], [88.8, 36.4], [94.6, 49.8], [75.6, 60.4], [81, 46.6]]) on('kh_gras0', x, z, 26, 0, { tint: [0.95, 0.7, 1] });
  on('hleiche0', 86.6, 50, 42);
  on('hleiche1', 90.2, 57, 32);
  on('hrest0', 84.6, 55.4, 40);
  put('kr_liegend', 79.6, LOW, 40.2, 84, { tint: [0.9, 0.8, 1] });
  on('hgerippe', 77.6, 43.2, 26);
  on('bh_lichtb', 82.2, 40, 46, 0, { ...kerzen });

  // ---- Kirchenschiff: Bänke liegen zerschlagen, an den Säulen hängt die Gemeinde
  for (const s of [-1, 1]) {
    const m = (x: number): number => C + s * (C - x);
    put('hgerippe', m(44.3), MID, 83.8, 26);
    on('hkreuz', m(41), 88.6, 46);
    on('hpfahl0', m(41.4), 94.2, 16);
    on('hrest0', m(45.6), 91.4 + s, 40);
    on('hbank', m(41.6), 82 + s * 0.8, 74);
    put('kr_kalt', m(46.6), MID, 79.6, 40, { ...feuer, phase: s });
    on('hgalgen', m(35), 84.4, 76);
    on('kh_grab2', m(36.8), 90.4, 28);
  }
  on('hleiche0', 46.4, 86, 42);
  on('hleiche1', 53.8, 82.6, 32);
  on('kh_glocke', 55, 88.6, 64);
  flat('hschaedel', C, MID + 1.1, 95.94, 116, NORTH);
  flat('kh_banner', 46, MID + 2.9, 95.95, 36, NORTH, { ...hang, ...feuer, rate: 3, wind: true, tint: [0.7, 0.8, 1] });
  flat('kh_banner', 54, MID + 2.9, 95.95, 36, NORTH, { ...hang, ...feuer, rate: 3, wind: true, phase: 1, tint: [0.7, 0.8, 1] });

  // ---- Folterhof
  on('hgalgen', 26.4, 76.8, 92, 0, far);
  on('hgalgen', 28.6, 88, 82, 0, far);
  on('hrad', 22.6, 75.6, 60);
  on('hrad', 24.6, 90, 60);
  on('hbank', 22.4, 82.4, 78);
  on('hstuhl', 25.6, 81.2, 32);
  on('hblock', 21.4, 87, 50);
  on('hkreuz', 15.6, 76.2, 46);
  on('hbottich', 19.6, 80.4, 33);
  on('hbottich', 20.2, 89.8, 33);
  on('hjungfer1', 16.6, 88.2, 38);
  on('hleiche0', 24, 79, 42);
  on('hleiche1', 18.6, 77.2, 32);
  on('hrest0', 27.8, 81.4, 40);
  for (const [x, z] of [[14.8, 74.6], [19.8, 73.8], [29.4, 79]]) on('hpfahl0', x, z, 16, 0, far);
  flat('hrechen', 15, LOW + 0.7, 80.06, 52, SOUTH);
  on('hblock', 15.6, 82.4, 50);
  put('hkaefig', 16.8, LOW + CRYPT, 81.6, 22, hang);
  put('hkette', 14, LOW + CRYPT, 83, 8, hang);

  // ---- Glutinsel: verkohlte Bäume, Schwefel, Schädel im Fluss
  on('htot0', 73.6, 79.4, 104, 0, { ...far, tint: [0.6, 0.45, 0.4] });
  on('htot0', 85.6, 77, 104, 0, { ...far, tint: [0.6, 0.45, 0.4] });
  on('hschwefel', 76.4, 82.6, 40);
  on('hschwefel', 83.6, 87, 40);
  on('hschaedel', 75.4, 86.4, 96);
  on('hgerippe', 84, 80, 26);
  on('kr_asche0', 78.4, 77.6, 38);
  on('kr_asche0', 74.8, 77.8, 38);
  on('hpfahl0', 86.4, 85, 16, 0, far);
  on('hpfahl0', 72.6, 82.4, 16, 0, far);

  // ---- Titaneninsel: seine Rippen ragen aus der Erde
  put('bh_rippe0', 18, HIGH - 0.1, 11.4, 236, far);
  put('bh_rippe1', 19, HIGH - 0.1, 18.4, 220, far);
  put('bh_rippe0', 17, HIGH - 0.1, 22.4, 200, far);
  on('bh_haufen0', 24, 16.4, 56);
  on('bh_haufen0', 12.8, 16, 56);
  on('bh_haufen0', 21.4, 10.6, 52);
  on('hschaedel', 17.6, 16.6, 120);
  on('hleiche0', 22.4, 21, 42);
  on('hrest0', 14.6, 21.8, 40);
  for (const [x, z] of [[16, 9.6], [25.2, 12.2], [12.2, 13.4]]) on('hhand0', x, z, 17);

  // ---- Kristallinsel
  for (const [k, x, z, w, t] of [
    [0, 79, 18.4, 60, [1.2, 0.8, 1.2]],
    [1, 82.6, 17.4, 64, [1.3, 0.6, 1]],
    [0, 77.6, 21.6, 52, [0.7, 0.9, 1.4]],
    [1, 85.6, 21.4, 52, [1, 0.8, 1.4]],
    [0, 86.6, 14, 48, [1.3, 0.6, 1]],
    [1, 76.4, 12.6, 50, [0.6, 1.1, 1.3]],
    [0, 81, 10.4, 56, [1, 0.8, 1.4]],
  ] as [number, number, number, number, RGB][]) {
    on('klkristall' + k, x, z, w, 0, { tint: t, glow: 0.5, far: true });
  }
  on('hhalb0', 83.4, 21, 42);
  on('hhalb0', 78.6, 11.4, 42);
  on('hleiche1', 86.4, 17.6, 32);
  on('hgerippe', 75.2, 17.6, 26);

  // ---- was aufsteigt und was tropft
  for (const [x, z] of [[88, 49], [86, 58], [12, 44], [20, 58], [22, 18], [16, 12]]) P.push({ sprite: '', x, y: ground(x, z), z, w: 0, emit: 'mist' });
  for (const [x, z] of [[77, 80.4], [83.4, 85.4]]) P.push({ sprite: '', x, y: ground(x, z), z, w: 0, emit: 'fume' });
  for (const [x, z, h, rate] of [[41, 22.6, 4.8, 0.5], [59, 22.6, 4.8, 0.45], [17.6, 51, CRYPT, 0.5], [16.8, 81.6, CRYPT, 0.6]]) P.push({ sprite: '', x, y: ground(x, z) + h, z, w: 0, emit: 'drip', rate, phase: x * 1.37 });
  return P;
}

/** Der Titan, dem die Rippen gehören, war nicht der einzige: einer krallt sich noch an seine Insel */
const bodies = (emit: Emit): void => titanenhand(20, HIGH, 9.4, 1, { bein: T.TITAN_BEIN, russ: T.TITAN_RUSS, horn: T.TITAN_HORN }, emit);

export const SONNENGRAB: ArenaDef = {
  id: 'sonnengrab',
  name: 'THE SUNGRAVE',
  where: 'IN THE SUNGRAVE',
  fein: true,
  himmel: 'sonnengrab',
  unlockWave: UNLOCK_WAVE,
  cells: CELLS,
  map: MAP,
  heights: HEIGHTS,
  lintelTex: T.KE_PFEILER_TOP,
  rimTex: T.KH_RETAIN,
  capTex: T.KH_CAP,
  rockTex: fels,
  flanks: true,
  stacked: true,
  // im Kirchenschiff: der Blick geht den Teppich entlang über Brücke und Altar zum Grabmal, darüber steht das Loch
  start: { x: C, z: 90.4, yaw: -Math.PI / 2 },
  altar: { x: C, z: C },
  spawnPath: 40,
  lightBudget: 38,
  wet: (x, z) => at(Math.floor(x), Math.floor(z)) === '~',
  leaps: LEAPS,
  pull: true,
  stars: STARS,
  mirrors: [
    { y: LOW, x0: 72, z0: 32, x1: 99, z1: 68, k: 0.9, sky: true },
    { y: HIGH, x0: 70, z0: 6, x1: 92, z1: 28, k: 0.95, sky: true },
    { y: TOP, x0: 36, z0: 2, x1: 64, z1: 29, k: 0.95, sky: true },
    // Altarinsel, Brücke, Kirchenschiff und Klosterhof liegen auf einer Höhe
    { y: MID, x0: 8, z0: 30, x1: 71, z1: 70, k: 1, sky: true },
    { y: MID, x0: 34, z0: 64, x1: 66, z1: 98, k: 1, sky: true },
  ],
  musicKey: -4,
  boss: 'THE SUN EATER',
  bossKind: 'sun',
  tip: 'WHEN THE HOLE INHALES, GET BEHIND A WALL! AWAY FROM THE EDGE!',
  tipCol: GOLD,
  theme: {
    fog: [0.03, 0.018, 0.055],
    fogDensity: 0.011,
    ambient: [0.165, 0.135, 0.24],
    moonDir: [0.12, 0.62, -0.78],
    moonCol: [0.42, 0.33, 0.24],
    glow: [1.0, 0.36, 0.06],
    sky: {
      top: [0.01, 0.008, 0.03],
      horizon: [0.2, 0.07, 0.28],
      auroraA: [0.12, 0.62, 0.72],
      auroraB: [0.8, 0.2, 0.62],
      moon: [1, 0.86, 0.56],
      moonDark: [0.86, 0.42, 0.1],
      halo: [0.62, 0.34, 0.12],
      ridge: [0.012, 0.01, 0.028],
    },
  },
  lights,
  fixed,
  props,
  bodies: (_a, emit) => bodies(emit),
};
