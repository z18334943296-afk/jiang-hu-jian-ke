"use strict";
/* ================= 天下第一篇 · 多结局分支（v8.3：纯剧情） =================
   论剑连胜三场后不再直接结算，先进入本篇：三条路任选一条走下去，
   每条路 2–3 个剧情小节，每节 2–3 个选项只影响叙事走向与结尾细节，
   不改任何属性、银两、气血、丹药、名声数值，不耗体力、不耗日子。
   走完一路后调用现有 endRun，结局名为该路的名字。 */
var EPILOGUE_ENDINGS = ["开宗立派", "归隐山林", "云游四海"];

var EPILOGUE_PATHS = [
  {
    id: "sect", ending: "开宗立派", name: "开宗立派", tag: "宗",
    hint: "在山下立一块招牌，把你这一身剑法传下去",
    beats: [
      {
        title: "立派之地",
        text: function (run) {
          if (run.sectId) return "你下了华山，在山脚的旧道观前停下脚步。道观年久失修，门前一株老槐树，枝叶间漏下细碎的阳光。你在「" + sectName(run.sectId) + "」学过艺，剑法里有师门的影子；如今自立门户，倒也不算忘本——开宗立派，就从这里开始。";
          return "你下了华山，在山脚的旧道观前停下脚步。道观年久失修，门前一株老槐树，枝叶间漏下细碎的阳光。你无门无派，一路独行走到今天——开宗立派，就是从零开始。";
        },
        choices: [
          { label: "修葺道观，挂牌开宗", hint: "正正经经立个门户", pick: { site: "hall" }, result: "你请来山下的工匠，三个月后，道观焕然一新，门头上挂起你亲手写的匾额。消息传出去，江湖上想拜师的人，排到了山脚下。" },
          { label: "不立山门，只收有缘人", hint: "剑法传人，不在多", pick: { site: "fate" }, result: "你没有挂牌，也没有大张旗鼓，只在观门口贴了一张字条：‘有缘者，可叩门。’来的人不多，但每一个，都是走了很远的路来的。" },
          { label: "回旧地开宗", hint: "从哪里来，回哪里去", pick: { site: "home" }, result: "你没有留在华山脚下，而是回到了出发的地方。乡亲们认出了你，孩子们围着你的剑转——开宗的地方选在这里，倒也合你的心意。" }
        ]
      },
      {
        title: "首徒",
        text: "开宗的消息传开没几天，第一个求拜师的人就跪在了门前。他不过十五六岁，衣衫单薄，手里攥着一把豁了口的柴刀——说想学剑，学成了回去护着村子。你看着他，想起自己当年提着剑出门的样子。",
        choices: [
          { label: "收他为徒，从基础教起", hint: "先练三年基本功", pick: { disciple: "basic" }, result: "你收下了他。第一课不是剑招，是挑水、劈柴、站桩——你当年怎么过来的，他就怎么过来。" },
          { label: "先考他三日，再定去留", hint: "入门之前，先看心性", pick: { disciple: "test" }, result: "你让他先在观里住下，劈三天柴、挑三天水。三日之后，他手上起了泡，却一声没吭——你点了点头：这孩子，留得。" },
          { label: "赠他剑谱，结个善缘", hint: "不收徒，只传剑", pick: { disciple: "gift" }, result: "你没有收他为徒，却把一本手抄的剑谱塞进他怀里：‘照着练，练不明白再来问。’他抱着剑谱千恩万谢地走了——你这一派还没开张，就先结了个善缘。" }
        ]
      },
      {
        title: "立规矩",
        text: "弟子渐渐多了起来，观里热闹了，可麻烦也跟着来了：两个弟子为了一招剑法的对错争得面红耳赤，还有人偷偷下山去跟人比剑。你知道，是时候立规矩了。",
        choices: [
          { label: "立三条门规，刻在石碑上", hint: "剑可传，规矩不可破", pick: { rule: "three" }, result: "你立了三条门规，刻在观门口的石碑上：不欺弱、不逞凶、不忘本。弟子们轮流在碑前读，读完再练剑。" },
          { label: "只留一条：不许恃强凌弱", hint: "规矩越少，越要守住", pick: { rule: "one" }, result: "你只立了一条规矩——不许恃强凌弱。‘别的都可以商量，这一条，谁犯谁走。’弟子们记下了，一个字也不敢忘。" },
          { label: "不立规矩，各凭本心", hint: "剑心若正，何须门规", pick: { rule: "none" }, result: "你没有立任何规矩。‘剑心若正，何须门规；剑心若邪，门规也拦不住。’你只要求他们每天练剑之前，先想一想：这一剑，是为谁出的。" }
        ]
      }
    ],
    closing: function (run, picks) {
      var place = picks.site === "home" ? "你开宗的那处旧地" : "华山脚下的道观";
      var ruleLine = picks.rule === "three" ? "石碑上的三条门规，至今无人敢犯。" : picks.rule === "one" ? "那一条‘不许恃强凌弱’，至今无人敢犯。" : "你没立过一条规矩，可你的弟子，比谁都守规矩。";
      return "数年之后，" + place + "成了江湖上人人知道的地方。你的弟子们下山行走，剑法里有你的影子，规矩里有你的脾气。江湖上提起你的名字，不再只说‘天下第一’，还要加上一句——开山祖师。" + ruleLine;
    }
  },
  {
    id: "retire", ending: "归隐山林", name: "归隐山林", tag: "隐",
    hint: "卸剑归山，从此江湖只剩你的传说",
    beats: [
      {
        title: "归山",
        text: "你没有在华山多留半日。论剑台的喝彩声还在身后，你已经收剑入鞘，下了山。行到半路，你拐进一条无人的山道——那座你多年前路过的小山，山上有竹、有泉、有茅屋，正好归隐。",
        choices: [
          { label: "结庐竹林，深居简出", hint: "清静，正是我想要的", pick: { home: "deep" }, result: "你在竹林深处结了三间茅屋，门前种菜、屋后种竹。除了偶尔下山买盐，你几乎不与人来往——清静，正是你想要的。" },
          { label: "留在半山，离人间不远", hint: "隐得彻底，不如隐得自在", pick: { home: "half" }, result: "你没有躲进深山，只在半山腰搭了间屋子。山下镇子上的烟火气，抬头就能看见——隐得彻底，不如隐得自在。" },
          { label: "先回旧地看一眼再走", hint: "这一回，是真的走了", pick: { home: "farewell" }, result: "归隐之前，你先回了一趟出发的地方。乡亲们摆了酒，你喝到半夜，第二天一早，悄悄上了山——这一回，是真的走了。" }
        ]
      },
      {
        title: "故人来访",
        text: function (run) {
          var who = (run.allies && run.allies[0]) ? "是你当年结交的「" + run.allies[0] + "」，冒雨上山来，只为看你一眼" : "是你当年在江湖上结交的一位朋友，冒雨上山来，只为看你一眼";
          return "隐居的第三个月，一个雨夜，有人叩响了你的柴门。" + who + "，问你一句：‘天下第一，住在这儿？’";
        },
        choices: [
          { label: "请他进屋，温酒夜话", hint: "聊的都是旧事", pick: { guest: "wine" }, result: "你请他进屋，温了酒，两人对坐到天亮。聊的都是旧事——谁的剑快、谁的酒烈、哪一年的雪最大。天亮他下山时说：‘你住这儿，我放心了。’" },
          { label: "只在门口说了几句", hint: "不是不见情分，是怕江湖找上门", pick: { guest: "door" }, result: "你没有请他进屋，只在门口站着说了几句。不是不见情分，是怕这一请，江湖就又找上门来了。他懂，拱了拱手，下山去了。" },
          { label: "留他住下，教他一招", hint: "静里多一点人情味", pick: { guest: "teach" }, result: "你留他在山上住了三日，临走时教了他一招你压箱底的剑法。他走后，山里又静了下来——只是这静里，多了一点人情味。" }
        ]
      },
      {
        title: "江湖再请",
        text: "半年之后，江湖上出了一件大事，各派掌门联名写了封信送上山，请你出山主持公道。信就放在你桌上，压着你那把剑。你看着信，知道这是一道选择题。",
        choices: [
          { label: "回信婉拒，山里清静", hint: "山中无事，勿要再请", pick: { call: "refuse" }, result: "你回了一封短信，只有八个字：‘山中无事，勿要再请。’从那以后，再没人上山请你——江湖终于明白，你是真的退了。" },
          { label: "出山一次，了却此事", hint: "江湖欠你的，这次还清了", pick: { call: "once" }, result: "你出了一次山，把事情料理得干净利落，然后在众人挽留声中，头也不回地回了山。江湖欠你的，这一次，算是还清了。" },
          { label: "荐一位故友出山代劳", hint: "江湖上的事，总要有人管", pick: { call: "refer" }, result: "你没有出山，却荐了一位故友去主持公道。江湖上的事，总要有人管——只是从此以后，那个人不再是你。" }
        ]
      }
    ],
    closing: function (run, picks) {
      var callLine = picks.call === "refuse" ? "那封婉拒的短信，后来被人抄了下来，贴在山脚的茶馆里。" : picks.call === "once" ? "你那一次出山，成了江湖上最后一次见到你；再往后，谁也没见过你下山。" : "你荐去的那位故友，后来成了江湖上新的主心骨——而你，安心做你的山里人。";
      return "此后山中无事，竹声、泉声、读书声，就是你全部的江湖。偶尔有路过的人问起山上住着谁，山下人只说：‘住着一位剑客，天下第一的那个。’" + callLine;
    }
  },
  {
    id: "wander", ending: "云游四海", name: "云游四海", tag: "游",
    hint: "仗剑远游，天下之大，走到哪算哪",
    beats: [
      {
        title: "远游",
        text: "夺魁的第二天，你就走了。没有告别，没有行李，只带了一把剑、一壶酒。你一路向西，走过戈壁、穿过大漠——天下第一的剑，该去看看天下第一以外的江湖。",
        choices: [
          { label: "一路向西，去看大漠孤烟", hint: "这里的江湖，一点都不一样", pick: { way: "west" }, result: "你一路向西，走到大漠边上，看长河落日、孤烟直起。漠北的风吹得剑鞘嗡嗡响——这里的江湖，和中原一点都不一样。" },
          { label: "乘船出海，去寻海外剑客", hint: "那一路剑，到底是什么模样", pick: { way: "sea" }, result: "你在东海边上了一条船，往海外去。传说海外有剑客，剑法自成一路，从不踏足中原——你想去看看，那一路剑，到底是什么模样。" },
          { label: "先在中原走一圈，了却旧恩怨", hint: "债清了，人轻了，才上路", pick: { way: "debts" }, result: "远游之前，你先在中原走了一圈：还了一个旧人情，了却一段旧恩怨。债清了，人轻了，这才真正上路。" }
        ]
      },
      {
        title: "异域剑客",
        text: "半个月后，你遇到了一位异域剑客。他的剑是弯的，招式也是弯的，路数闻所未闻。他看了你的剑一眼，说：‘中原的天下第一？来，比一场。’",
        choices: [
          { label: "欣然应战，点到为止", hint: "他的剑，也一样", pick: { duel: "fight" }, result: "你欣然应战，两人斗了三十招，点到为止。他收剑大笑：‘中原剑法，果然名不虚传。’你也笑：‘你的剑，也一样。’" },
          { label: "先论剑，再动手", hint: "打得比论剑还痛快", pick: { duel: "talk" }, result: "你没有立刻拔剑，先与他席地论了半日剑。论到兴起处，两人同时起身，斗了一场——这一架，打得比论剑还痛快。" },
          { label: "婉拒比试，只交朋友", hint: "这一夜，胜过十场比剑", pick: { duel: "wine" }, result: "你婉拒了比试，却请他喝了酒。酒过三巡，他把自己的剑法讲给你听，你也把中原的剑法讲给他听——这一夜，胜过十场比剑。" }
        ]
      },
      {
        title: "传说再起",
        text: "你的名字，随着商队和海船，传到了更远的地方。有人说，中原的天下第一在漠北出现过；有人说，他在海外打败了弯刀剑客；还有人说，他早就死了，死的只是一道影子。你听着这些传说，笑了笑，继续赶路。",
        choices: [
          { label: "任传说去，不解释", hint: "江湖需要传说，而你只需要路", pick: { tale: "ignore" }, result: "你从不解释。传说越传越离谱，你越走越远——江湖需要传说，而你只需要路。" },
          { label: "偶尔现身，留一剑而去", hint: "传说一剑一剑续下去", pick: { tale: "sword" }, result: "你偶尔会在某个地方现身，留下一剑，再飘然远去。见过那一剑的人，回去能讲一辈子——传说，就这样一剑一剑续了下去。" },
          { label: "写下游记，寄回中原", hint: "你的传说，从此有了文字", pick: { tale: "notes" }, result: "你把一路的见闻写成游记，托商队寄回中原。江湖上的人读着你的游记，才知道天下有多大——你的传说，从此有了文字。" }
        ]
      }
    ],
    closing: function (run, picks) {
      var taleLine = picks.tale === "ignore" ? "关于你的传说，至今没有一句是准的，也没有一句是错的。" : picks.tale === "sword" ? "有人数过，你留下的那几剑，如今都成了当地剑馆的镇馆之宝。" : "你的游记后来被印成了书，书的扉页上只写了一句话：‘路，还长着呢。’";
      return "后来，你的名字成了一个谜，也成了一盏灯。年轻的剑客们上路时，都会想起那个仗剑远游的人——天下那么大，剑那么长，路，还长着呢。" + taleLine;
    }
  }
];

function epiloguePathById(id) {
  for (var i = 0; i < EPILOGUE_PATHS.length; i++) if (EPILOGUE_PATHS[i].id === id) return EPILOGUE_PATHS[i];
  return null;
}
function epilogueBeatText(beat, run) {
  return (typeof beat.text === "function") ? beat.text(run) : beat.text;
}

/* v8.4：校验读档得到的篇章状态并做安全修复；路径非法整段丢弃，步数越界夹紧，
   结果非文字清空，选择只保留已知键的字符串值。返回修复后的状态或 null。 */
var EPILOGUE_PICK_KEYS = ["site", "disciple", "rule", "home", "guest", "call", "way", "duel", "tale"];
function validateEpilogue(ep) {
  if (!ep || typeof ep !== "object" || Array.isArray(ep)) return null;
  var path = null;
  if (ep.path !== null && ep.path !== undefined) {
    path = epiloguePathById(ep.path);
    if (!path) return null;
  }
  var beat = (typeof ep.beat === "number" && isFinite(ep.beat)) ? Math.floor(ep.beat) : 0;
  if (!path) beat = 0;
  else beat = Math.max(0, Math.min(path.beats.length, beat));
  var result = (typeof ep.result === "string") ? ep.result : null;
  var picks = {};
  if (ep.picks && typeof ep.picks === "object" && !Array.isArray(ep.picks)) {
    EPILOGUE_PICK_KEYS.forEach(function (k) {
      if (typeof ep.picks[k] === "string") picks[k] = ep.picks[k];
    });
  }
  return { path: path ? path.id : null, beat: beat, result: result, picks: picks };
}

/* 论剑第三场胜利后进入本篇：称号当场记下，之后无论选哪条路都保留。 */
function startEpilogue() {
  var run = S.run;
  if (!run) return;
  if (S.meta.titles.indexOf("天下第一") < 0) S.meta.titles.push("天下第一");
  S.epilogue = { path: null, beat: 0, result: null, picks: {} };
  S.run = Object.assign({}, run, { log: ["华山之巅连胜三杰，夺得「天下第一」。接下来，江湖问你：夺魁之后，你要往哪条路走？"].concat(run.log).slice(0, 40) });
  save(); /* v8.4：夺魁入篇当场落盘，不等 300ms 防抖，称号与篇章入口立即持久化 */
  SFX.chapterClear(); /* v8.7：夺魁入篇音效（五声音阶琶音） */
  S.screen = "epilogue";
  render();
}

function renderEpilogue() {
  var run = S.run, ep = S.epilogue;
  if (!run || !ep) { S.screen = run ? "main" : "start"; return render(); }
  var h = '<main class="wrap" style="padding-top:1rem">' + chapterTabsHtml(run);
  h += '<div style="margin-top:.75rem;border:2px solid var(--border);border-radius:var(--radius);background:var(--surface);padding:1.25rem">';
  h += '<p class="font-cal" style="margin:0;text-align:center;font-size:20px;color:var(--gold)">✦ 天下第一篇 ✦</p>';
  if (!ep.path) {
    h += '<h2 class="font-cal" style="margin:.5rem 0 0;text-align:center;font-size:30px">夺魁之后</h2>' +
      '<p style="margin:.75rem 0 0;font-size:15px;line-height:1.9">柳飞烟的剑垂了下去。华山之巅先是一片寂静，随即爆发出山呼海啸般的喝彩。你站在论剑台中央，剑还未归鞘——天下第一，已经是你的了。可江湖不会就此散场，它在问你：夺魁之后，你要往哪条路走？</p>' +
      '<div style="margin-top:1.25rem;display:flex;flex-direction:column;gap:.5rem">';
    EPILOGUE_PATHS.forEach(function (p) {
      h += '<button type="button" class="action-row" data-epilogue-path="' + p.id + '" style="border-color:var(--gold)"><span class="action-tile" style="background:var(--gold)">' + esc(p.tag) + '</span><span style="flex:1;text-align:left"><span style="display:block;font-size:16px;font-weight:600">' + esc(p.name) + '</span><span style="display:block;font-size:12px;color:var(--dim)">' + esc(p.hint) + '</span></span></button>';
    });
    h += '</div><p style="margin:.75rem 0 0;text-align:center;font-size:12px;color:var(--dim)">选定之后不能回头——三条路，各有各的江湖。</p>';
  } else {
    var path = epiloguePathById(ep.path);
    if (!path) { S.epilogue = { path: null, beat: 0, result: null, picks: {} }; return render(); }
    h += '<h2 class="font-cal" style="margin:.5rem 0 0;text-align:center;font-size:30px">' + esc(path.name) + '</h2>';
    if (ep.beat >= path.beats.length) {
      /* 收束：按之前选项拼一句结尾细节，然后落幕结算 */
      h += '<p style="margin:.75rem 0 0;font-size:15px;line-height:1.9">' + esc(path.closing(run, ep.picks)) + '</p>' +
        '<p style="margin:.75rem 0 0;text-align:center;font-size:12px;color:var(--dim)">这一世的故事，到这里就讲完了。</p>' +
        '<button type="button" id="epilogue-finish" class="btn-accent font-cal" style="margin-top:1rem;min-height:3.5rem;width:100%;font-size:22px;letter-spacing:.2em">落 幕</button>';
    } else {
      var beat = path.beats[ep.beat];
      h += '<p style="margin:.25rem 0 0;text-align:center;font-size:12px;color:var(--gold)">第 ' + (ep.beat + 1) + ' 节 · ' + esc(beat.title) + '</p>' +
        '<p style="margin:.75rem 0 0;font-size:15px;line-height:1.9">' + esc(epilogueBeatText(beat, run)) + '</p>';
      if (ep.result) {
        h += '<div class="slash-in" style="margin-top:1.25rem;border:1px solid var(--gold);border-radius:var(--radius);background:var(--surface-2);padding:1rem">' +
          '<p style="margin:0;font-size:15px;line-height:1.9">' + esc(ep.result) + '</p>' +
          '<button type="button" id="epilogue-continue" class="btn-accent" style="margin-top:1rem;min-height:3.25rem;width:100%;font-size:16px;font-weight:600">继续</button></div>';
      } else {
        h += '<div style="margin-top:1.25rem;display:flex;flex-direction:column;gap:.5rem">';
        beat.choices.forEach(function (ch, i) {
          h += '<button type="button" class="choice-btn" data-epilogue-choice="' + i + '">' +
            '<span style="font-size:16px;font-weight:600">' + esc(ch.label) + '</span>' +
            (ch.hint ? '<span style="display:block;margin-top:2px;font-size:12px;color:var(--dim)">' + esc(ch.hint) + '</span>' : '') +
            '</button>';
        });
        h += '</div><p style="margin:.25rem 0 0;text-align:center;font-size:12px;color:var(--dim)">江湖无悔——选定之后，不能回头。</p>';
      }
    }
  }
  h += '</div></main>';
  app.innerHTML = h;
  if (!ep.path) {
    app.querySelectorAll("[data-epilogue-path]").forEach(function (b) {
      b.addEventListener("click", function () {
        var p = epiloguePathById(b.getAttribute("data-epilogue-path"));
        if (!p || !S.epilogue) return;
        S.epilogue.path = p.id;
        S.epilogue.beat = 0;
        S.epilogue.result = null;
        saveSoon();
        render();
      });
    });
    return;
  }
  var pathNow = epiloguePathById(ep.path);
  if (!pathNow) return;
  if (ep.beat >= pathNow.beats.length) {
    document.getElementById("epilogue-finish").addEventListener("click", function () {
      if (!S.epilogue || !S.run) return; /* v8.4：防重复落幕——已结算或已无 run 时不再结算 */
      var ending = pathNow.ending;
      var finalRun = S.run;
      S.epilogue = null;
      if (finalRun) endRun(finalRun, ending, "");
    });
    return;
  }
  if (ep.result) {
    document.getElementById("epilogue-continue").addEventListener("click", function () {
      if (!S.epilogue) return;
      S.epilogue.result = null;
      S.epilogue.beat += 1;
      saveSoon();
      render();
    });
    return;
  }
  app.querySelectorAll("[data-epilogue-choice]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!S.epilogue || S.epilogue.result) return;
      var beat = pathNow.beats[S.epilogue.beat];
      var ch = beat && beat.choices[Number(b.getAttribute("data-epilogue-choice"))];
      if (!ch) return;
      if (ch.pick) {
        Object.keys(ch.pick).forEach(function (k) { S.epilogue.picks[k] = ch.pick[k]; });
      }
      S.epilogue.result = ch.result;
      saveSoon();
      render();
    });
  });
}
