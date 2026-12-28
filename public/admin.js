(function () {
  "use strict";
  var el = function (id) { return document.getElementById(id); };
  var loginView = el("loginView"), consoleView = el("consoleView");
  var loginForm = el("loginForm"), loginBtn = el("loginBtn"), passwordInput = el("adminPassword"), loginMsg = el("loginMsg");
  var adminMsg = el("adminMsg"), listEl = el("adminDanmakuList"), summaryEl = el("adminSummary"), logoutBtn = el("logoutBtn");
  var token = "", dmList = [], loginBusy = false;

  function setMsg(node, text) { node.textContent = text || ""; }
  function fmtTime(ts) { var d = new Date(ts); function p(n) { return (n < 10 ? "0" : "") + n; } return p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes()); }

  function verify(value) {
    return fetch("/api/admin/verify", { method: "POST", headers: { "x-admin-token": value } })
      .then(function (r) {
        return r.json().then(function (data) { return { ok: r.ok, status: r.status, data: data || {} }; }, function () { return { ok: r.ok, status: r.status, data: {} }; });
      });
  }

  function showLogin(message) {
    token = "";
    sessionStorage.removeItem("weddingAdmin");
    consoleView.hidden = true;
    loginView.hidden = false;
    listEl.innerHTML = "";
    setMsg(adminMsg, "");
    setMsg(loginMsg, message || "");
    passwordInput.value = "";
    passwordInput.focus();
  }

  function showConsole() {
    loginView.hidden = true;
    consoleView.hidden = false;
    setMsg(loginMsg, "");
  }

  function renderList() {
    listEl.innerHTML = "";
    var builtinCount = 0;
    if (!dmList.length) {
      var empty = document.createElement("li");
      empty.className = "admin-empty";
      empty.textContent = "暂时没有弹幕";
      listEl.appendChild(empty);
    } else {
      dmList.slice().reverse().forEach(function (d) {
        if (d.builtin) builtinCount++;
        var li = document.createElement("li");
        var main = document.createElement("div");
        main.className = "dm-main";
        var nm = document.createElement("span");
        nm.className = "dm-name";
        nm.textContent = d.name + "：";
        var tx = document.createElement("span");
        tx.textContent = d.text;
        var tm = document.createElement("span");
        tm.className = "dm-time";
        tm.textContent = fmtTime(d.createdAt);
        main.appendChild(nm);
        main.appendChild(tx);
        main.appendChild(tm);
        li.appendChild(main);
        if (d.builtin) {
          var tag = document.createElement("span");
          tag.className = "dm-tag";
          tag.textContent = "内置";
          li.appendChild(tag);
        } else {
          var del = document.createElement("button");
          del.type = "button";
          del.className = "dm-del";
          del.textContent = "删除";
          del.addEventListener("click", function () { deleteOne(d, del); });
          li.appendChild(del);
        }
        listEl.appendChild(li);
      });
    }
    summaryEl.textContent = "共 " + dmList.length + " 条弹幕 · 内置 " + builtinCount + " 条不可删除";
  }

  function loadState() {
    return fetch("/api/state")
      .then(function (r) { return r.json(); })
      .then(function (data) { dmList = data.danmaku || []; renderList(); })
      .catch(function () { setMsg(adminMsg, "加载弹幕失败，请刷新重试"); });
  }

  function enterConsole(value) {
    token = value;
    sessionStorage.setItem("weddingAdmin", value);
    showConsole();
    setMsg(adminMsg, "");
    loadState();
  }

  function deleteOne(d, btn) {
    if (!window.confirm("确定删除「" + d.name + "：" + d.text + "」吗？")) return;
    btn.disabled = true;
    fetch("/api/danmaku/" + encodeURIComponent(d.id), { method: "DELETE", headers: { "x-admin-token": token } })
      .then(function (r) {
        return r.json().then(function (data) { return { ok: r.ok, status: r.status, data: data || {} }; }, function () { return { ok: r.ok, status: r.status, data: {} }; });
      })
      .then(function (res) {
        if (!res.ok || res.data.error) {
          btn.disabled = false;
          if (res.status === 403) { showLogin("口令已失效，请重新输入"); return; }
          setMsg(adminMsg, res.data.error || "删除失败，请重试");
          return;
        }
        dmList = res.data.danmaku || dmList;
        renderList();
        setMsg(adminMsg, "已删除一条弹幕");
      })
      .catch(function () { btn.disabled = false; setMsg(adminMsg, "网络开小差，请稍后再试"); });
  }

  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (loginBusy) return;
    var value = passwordInput.value.trim();
    if (!value) { setMsg(loginMsg, "请输入管理口令"); return; }
    loginBusy = true;
    loginBtn.disabled = true;
    setMsg(loginMsg, "正在验证口令…");
    verify(value).then(function (res) {
      if (res.ok && res.data.ok) {
        setMsg(loginMsg, "");
        enterConsole(value);
      } else {
        setMsg(loginMsg, res.data.error || "管理员口令不对");
        passwordInput.select();
      }
    }).catch(function () {
      setMsg(loginMsg, "网络开小差，请稍后再试");
    }).then(function () {
      loginBusy = false;
      loginBtn.disabled = false;
    });
  });

  logoutBtn.addEventListener("click", function () { showLogin("已退出管理"); });

  var saved = sessionStorage.getItem("weddingAdmin") || "";
  if (saved) {
    verify(saved).then(function (res) {
      if (res.ok && res.data.ok) enterConsole(saved);
      else showLogin("");
    }).catch(function () { showLogin("网络开小差，请刷新重试"); });
  } else {
    showLogin("");
  }
})();
