/* ===================================================================
   KnowBridge — story video, YouTube players and Ask search.
   Shared header/footer logic lives in layout.js.
   =================================================================== */
(function () {
  "use strict";

  /* ---------- Watch the Story: synced captions + beats ---------- */
  var video = document.getElementById("storyVideo");
  var caption = document.getElementById("storyCaption");
  var beats = Array.prototype.slice.call(document.querySelectorAll("#storyBeats li"));

  // Each shot is ~5 seconds long.
  var SEG = 5.0417;
  var script = [
    { t: 0, text: "Sometimes academia feels a little like Hogwarts." },
    { t: 1, text: "Extraordinary knowledge lives inside its libraries, archives, and research centres." },
    { t: 2, text: "Scholars spend years creating, preserving, and expanding that knowledge." },
    { t: 3, text: "Yet many people never reach it — not because they don’t care, but because the distance feels too great." },
    { t: 4, text: "KnowBridge was built to bridge research and society, expertise and curiosity." },
    { t: 5, text: "Because knowledge should not stay behind walls. Knowledge Access Matters.", final: true }
  ];

  function segmentIndex(time) {
    var i = Math.floor(time / SEG);
    if (i < 0) i = 0;
    if (i > script.length - 1) i = script.length - 1;
    return i;
  }

  if (video && caption) {
    video.addEventListener("timeupdate", function () {
      var i = segmentIndex(video.currentTime);
      var line = script[i];
      var text = window.KB_T ? window.KB_T("cap." + (i + 1), line.text) : line.text;
      if (caption.textContent !== text) caption.textContent = text;
      caption.classList.add("show");
      caption.classList.toggle("final", !!line.final);
      beats.forEach(function (b, idx) { b.classList.toggle("active", idx === i); });
    });
    video.addEventListener("pause", function () {
      if (video.currentTime === 0 || video.ended) caption.classList.remove("show");
    });
    video.addEventListener("ended", function () {
      beats.forEach(function (b) { b.classList.remove("active"); });
    });
    beats.forEach(function (b, idx) {
      b.tabIndex = 0;
      b.setAttribute("role", "button");
      function jump() {
        video.currentTime = idx * SEG + 0.05;
        video.play();
      }
      b.addEventListener("click", jump);
      b.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); jump(); }
      });
    });
  }

  /* ---------- YouTube videos: swap the thumbnail for a player on click ----------
     YouTube refuses to embed on file:// pages, so there the link just opens YouTube. */
  document.querySelectorAll("a[data-yt]").forEach(function (link) {
    link.addEventListener("click", function (e) {
      if (location.protocol === "file:" || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      var box = document.createElement("div");
      box.className = "yt-embed";
      var frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + link.getAttribute("data-yt") + "?autoplay=1&rel=0&playsinline=1";
      frame.title = link.getAttribute("data-title");
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      box.appendChild(frame);
      link.replaceWith(box);
      frame.focus();
    });
  });

  /* ---------- Hero "Watch the Story" button ---------- */
  document.querySelectorAll("[data-play-story]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      var story = document.getElementById("story");
      if (story) story.scrollIntoView({ behavior: "smooth", block: "start" });
      if (video) {
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      }
    });
  });

  /* ---------- Ask KnowBridge: a small search over what is on the site ----------
     To make something findable, add a line here. "words" are extra search
     terms (any language); "soon" marks things that are not published yet. */
  var INDEX = [
    { title: "Your Doctor Is From 170 AD. Would You Trust Him?", kind: "video", href: "videos.html#ancient-medicine",
      words: "ancient medicine galen doctor physician prognosis health history rome greek medecine ancienne medecin histoire medicina antigua medico historia الطب القديم جالينوس طبيب تاريخ" },
    { title: "Ancient Medical KnowBridge", kind: "site", href: "https://fariselshammouty.github.io/ancient-medical-knowbridge/",
      words: "ancient medicine greek arabic manuscripts papyri scholars history search medecine ancienne grec arabe manuscrits medicina antigua griego manuscritos الطب القديم مخطوطات يوناني عربي" },
    { title: "The KnowBridge Story", kind: "video", href: "videos.html#story",
      words: "bridge academia university library knowledge film pont universite savoir puente universidad conocimiento جسر جامعة معرفة" },
    { title: "Why Knowledge Gets Stuck Behind Walls", kind: "story", href: "story-walls.html",
      words: "paywall open science access research jargon public humanities society journals savoir acces recherche societe conocimiento acceso investigacion sociedad معرفة بحث مجتمع" },
    { title: "How a Canon Is Made", kind: "podcast", href: "podcast.html", soon: true,
      words: "canon formation classics books history ideas formation livres libros ideas histoire historia كتب أفكار المعتمد" },
    { title: "Does AI Change What We Know?", kind: "podcast", href: "podcast.html", soon: true,
      words: "ai artificial intelligence technology machines knowledge change ia intelligence artificielle savoir inteligencia artificial conocimiento الذكاء الاصطناعي المعرفة تكنولوجيا" },
    { title: "What a Library Remembers", kind: "podcast", href: "episode-library.html", soon: true,
      words: "archives library memory history documents bibliotheque memoire biblioteca memoria archivos مكتبة أرشيف ذاكرة" },
    { title: "Translating Knowledge", kind: "podcast", href: "podcast.html", soon: true,
      words: "translation language multilingual arabic traduction langue traduccion idioma ترجمة لغة" },
    { title: "Medicine Before the Microscope", kind: "podcast", href: "podcast.html", soon: true,
      words: "ancient medicine greek arabic physicians healthcare history medecine ancienne medicina antigua الطب القديم" }
  ];
  var KINDS = { video: ["nav.videos", "Videos"], story: ["nav.stories", "Stories"], podcast: ["nav.podcast", "Podcast"], site: ["nav.ancient", "Ancient Medicine"] };
  var STOP = " what how does did do is are the and why who when where work about can que quoi comment est les des une sur qui como cual las los una por ";

  function tr(key, english) { return window.KB_T ? window.KB_T(key, english) : english; }
  function plain(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }

  function search(q) {
    var terms = plain(q).split(/[^\p{L}\p{N}]+/u).filter(function (w) {
      return w.length > 1 && STOP.indexOf(" " + w + " ") === -1;
    });
    var ranked = INDEX.map(function (item) {
      var words = plain(item.title + " " + item.words).split(/[^\p{L}\p{N}]+/u);
      var score = 0;
      terms.forEach(function (term) {
        // exact word, or the start of one ("medic" finds "medicine")
        if (words.indexOf(term) !== -1) score += 2;
        else if (term.length > 2 && words.some(function (w) { return w.indexOf(term) === 0; })) score += 1;
      });
      return { item: item, score: score };
    }).filter(function (r) { return r.score > 0; })
      .sort(function (a, b) { return b.score - a.score || (a.item.soon ? 1 : 0) - (b.item.soon ? 1 : 0); });
    // drop weak matches that only share a common word with the question
    return ranked.filter(function (r) { return r.score * 2 >= ranked[0].score; })
      .slice(0, 4)
      .map(function (r) { return r.item; });
  }

  var askForm = document.getElementById("askForm");
  var askInput = document.getElementById("askInput");
  var askResults = document.getElementById("askResults");

  function showResults() {
    var q = askInput.value.trim();
    askResults.textContent = "";
    if (!q) return;
    var found = search(q);
    if (!found.length) {
      var p = document.createElement("p");
      p.textContent = tr("ask.none", "Nothing on that yet. Try another word, or browse the topics below.");
      askResults.appendChild(p);
      return;
    }
    found.forEach(function (item) {
      var a = document.createElement("a");
      a.className = "ask-result";
      a.href = item.href;
      var title = document.createElement("strong");
      title.textContent = item.title;
      title.lang = "en";
      title.dir = "auto";
      var kind = document.createElement("span");
      kind.textContent = tr(KINDS[item.kind][0], KINDS[item.kind][1]) + (item.soon ? " · " + tr("soon", "Coming soon") : "");
      a.appendChild(title);
      a.appendChild(kind);
      askResults.appendChild(a);
    });
  }

  if (askForm && askInput && askResults) {
    askForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!askInput.value.trim()) askInput.focus();
      showResults();
    });
    askInput.addEventListener("input", function () { if (!askInput.value.trim()) showResults(); });
    document.querySelectorAll(".chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        askInput.value = chip.textContent.trim();
        showResults();
      });
    });
    document.addEventListener("kb:lang", showResults);
  }
})();
