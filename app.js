import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const config = window.MEMORIAL_CONFIG || {};
const supabase = createClient(config.supabaseUrl, config.supabaseKey);
const $ = (id) => document.getElementById(id);
const money = (value) => new Intl.NumberFormat("zh-TW", { maximumFractionDigits: 0 }).format(Number(value || 0));
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
let offerings = [];
let stories = [];
let incense = [];
let currentStory = 0;
let speaking = false;
let storyTimer = null;
let toastTimer = null;

function toast(message, error = false) {
  const el = $("toast");
  el.textContent = message;
  el.classList.toggle("is-error", error);
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3000);
}

function renderOfferings() {
  const total = offerings.reduce((sum, item) => sum + Number(item.amount), 0);
  $("totalAmount").textContent = "NT$ " + money(total);
  $("offeringCount").innerHTML = offerings.length + ' <small>筆</small>';
  $("offeringList").innerHTML = offerings.length
    ? offerings.map(item => `<div class="ledger-entry"><span>${escapeHTML(item.donor_name)}</span><strong>NT$ ${money(item.amount)}</strong></div>`).join("")
    : '<div class="empty-state compact"><span class="empty-symbol">簿</span><p>尚無奠儀登記</p><small>每一份心意，都會被妥善記下。</small></div>';
}

function renderIncense() {
  $("incenseCount").textContent = money(incense.length);
}

function renderStory() {
  $("storyCount").textContent = stories.length + " 則";
  if (!stories.length) {
    $("currentStoryName").textContent = "等待第一則故事";
    $("currentStoryText").textContent = "投稿的生前故事將在此輪播，主持人會依序為大家誦讀。";
    $("storyPosition").textContent = "尚未開始";
    $("readingProgress").style.width = "0%";
    return;
  }
  currentStory = (currentStory + stories.length) % stories.length;
  const story = stories[currentStory];
  $("currentStoryName").textContent = story.author_name;
  $("currentStoryText").textContent = story.content;
  $("storyPosition").textContent = `${currentStory + 1} / ${stories.length}`;
  $("readingProgress").style.width = `${((currentStory + 1) / stories.length) * 100}%`;
}

function stopReading() {
  speaking = false;
  clearTimeout(storyTimer);
  storyTimer = null;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  $("readToggle").textContent = "▶";
  $("voiceStatus").textContent = "語音待命";
  $("hostMessage").textContent = "讓我們靜心聆聽，珍藏每一段曾經的美好。";
  $("readingProgress").classList.remove("progress-active");
}

function speakCurrentStory() {
  if (!speaking || !stories.length) return;
  const story = stories[currentStory];
  $("voiceStatus").textContent = "主持人誦讀中";
  $("hostMessage").textContent = "現在為大家誦讀 " + story.author_name + " 分享的回憶。";
  $("readingProgress").classList.add("progress-active");
  if (!("speechSynthesis" in window)) {
    $("voiceStatus").textContent = "瀏覽器不支援語音";
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(story.content);
  utterance.lang = "zh-TW";
  utterance.rate = 0.88;
  utterance.pitch = 0.95;
  utterance.onend = () => {
    if (!speaking) return;
    storyTimer = setTimeout(() => {
      currentStory = (currentStory + 1) % stories.length;
      renderStory();
      speakCurrentStory();
    }, 1800);
  };
  utterance.onerror = () => {
    if (speaking) $("voiceStatus").textContent = "語音播放中斷";
  };
  window.speechSynthesis.speak(utterance);
}

async function loadAll() {
  const [o, s, i] = await Promise.all([
    supabase.from("memorial_offerings").select("*").order("created_at", { ascending: false }).limit(500),
    supabase.from("memorial_stories").select("*").order("created_at", { ascending: true }).limit(500),
    supabase.from("memorial_incense").select("id,created_at").order("created_at", { ascending: false }).limit(5000)
  ]);
  if (o.error) throw o.error;
  if (s.error) throw s.error;
  if (i.error) throw i.error;
  offerings = o.data || [];
  stories = s.data || [];
  incense = i.data || [];
  renderOfferings();
  renderStory();
  renderIncense();
}

$("incenseButton").addEventListener("click", async () => {
  const button = $("incenseButton");
  button.disabled = true;
  const { error } = await supabase.from("memorial_incense").insert({});
  button.disabled = false;
  if (error) return toast("捻香未能登記，請稍後再試。", true);
  toast("已為故人敬上一炷清香。");
});

$("offeringForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = $("offeringName").value.trim();
  const amount = Number($("offeringAmount").value);
  if (!name || !Number.isSafeInteger(amount) || amount < 1 || amount > 10000000) return toast("請確認姓名與奠儀金額。", true);
  $("offeringSubmit").disabled = true;
  const { error } = await supabase.from("memorial_offerings").insert({ donor_name: name, amount });
  $("offeringSubmit").disabled = false;
  if (error) return toast("白包登記失敗，請稍後再試。", true);
  $("offeringForm").reset();
  $("offeringDialog").close();
  toast("心意已登記於奠儀錄。");
});

$("storyContent").addEventListener("input", () => $("storyLength").textContent = $("storyContent").value.length);
$("storyForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const author_name = $("storyName").value.trim();
  const content = $("storyContent").value.trim();
  if (!author_name || !content) return toast("請填寫姓名與故事內容。", true);
  $("storySubmit").disabled = true;
  const { error } = await supabase.from("memorial_stories").insert({ author_name, content });
  $("storySubmit").disabled = false;
  if (error) return toast("故事投稿失敗，請稍後再試。", true);
  $("storyForm").reset();
  $("storyLength").textContent = "0";
  $("storyDialog").close();
  toast("故事已送出，感謝留下珍貴回憶。");
});

$("readToggle").addEventListener("click", () => {
  if (speaking) return stopReading();
  if (!stories.length) return toast("目前還沒有投稿故事。");
  speaking = true;
  $("readToggle").textContent = "Ⅱ";
  speakCurrentStory();
});
$("prevStory").addEventListener("click", () => {
  if (!stories.length) return;
  currentStory = (currentStory - 1 + stories.length) % stories.length;
  renderStory();
  if (speaking) speakCurrentStory();
});
$("nextStory").addEventListener("click", () => {
  if (!stories.length) return;
  currentStory = (currentStory + 1) % stories.length;
  renderStory();
  if (speaking) speakCurrentStory();
});


$("openOfferingDialog").addEventListener("click", () => $("offeringDialog").showModal());
$("openStoryDialog").addEventListener("click", () => $("storyDialog").showModal());
document.querySelectorAll("[data-dialog-close]").forEach(button => {
  button.addEventListener("click", () => button.closest("dialog").close());
});
document.querySelectorAll("dialog.memorial-dialog").forEach(dialog => {
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
});

supabase.channel("memorial-live")
  .on("postgres_changes", { event: "INSERT", schema: "public", table: "memorial_offerings" }, payload => {
    offerings = [payload.new, ...offerings].slice(0, 500);
    renderOfferings();
  })
  .on("postgres_changes", { event: "INSERT", schema: "public", table: "memorial_stories" }, payload => {
    stories = [...stories, payload.new].slice(-500);
    renderStory();
    toast("收到一則新的生前故事。");
  })
  .on("postgres_changes", { event: "INSERT", schema: "public", table: "memorial_incense" }, payload => {
    incense = [payload.new, ...incense].slice(0, 5000);
    renderIncense();
  })
  .subscribe();

loadAll().catch(error => {
  console.error(error);
  toast("雲端資料載入失敗，請確認資料庫設定。", true);
});
