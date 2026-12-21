import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const config = window.MEMORIAL_CONFIG || {};
const supabase = createClient(config.supabaseUrl, config.supabaseKey);
const $ = (id) => document.getElementById(id);

/* The replacement artwork is the original altar widened horizontally.
   Keep the existing 4:3 layout plane, but scale only the portrait's horizontal
   offset and width against the real image ratio. Its vertical position/height
   remain exactly as before. */
function alignCentralPhotoToWidenedBackground() {
  const background = document.querySelector(".altar-background-image");
  const frame = document.querySelector(".central-photo-frame");
  if (!background || !frame || !background.naturalWidth || !background.naturalHeight) return;

  const originalRatio = 4 / 3;
  const widenedRatio = (background.naturalWidth / background.naturalHeight) / originalRatio;
  const oldLeft = 42.73;
  const oldWidth = 6.67;
  const nextLeft = 50 + (oldLeft - 50) * widenedRatio;
  const nextWidth = oldWidth * widenedRatio;

  frame.style.setProperty("left", nextLeft.toFixed(4) + "%", "important");
  frame.style.setProperty("width", nextWidth.toFixed(4) + "%", "important");
}
 
const memorialBackgroundImage = document.querySelector(".altar-background-image");
if (memorialBackgroundImage) {
  const applyPortraitAlignment = () => alignCentralPhotoToWidenedBackground();
  if (memorialBackgroundImage.complete && memorialBackgroundImage.naturalWidth > 0) {
    applyPortraitAlignment();
  } else {
    memorialBackgroundImage.addEventListener("load", applyPortraitAlignment, { once: true });
  }
  window.addEventListener("resize", applyPortraitAlignment, { passive: true });
}


/* The replacement artwork is the original altar widened horizontally.
   Keep the existing 4:3 layout plane, but scale only the portrait's horizontal
   offset and width against the real image ratio. Its vertical position/height
   remain exactly as before. */
function alignCentralPhotoToWidenedBackground() {
  const background = document.querySelector(".altar-background-image");
  const frame = document.querySelector(".central-photo-frame");
  if (!background || !frame || !background.naturalWidth || !background.naturalHeight) return;

  const originalRatio = 4 / 3;
  const widenedRatio = (background.naturalWidth / background.naturalHeight) / originalRatio;
  const oldLeft = 42.73;
  const oldWidth = 6.67;
  const nextLeft = 50 + (oldLeft - 50) * widenedRatio;
  const nextWidth = oldWidth * widenedRatio;

  frame.style.setProperty("left", nextLeft.toFixed(4) + "%", "important");
  frame.style.setProperty("width", nextWidth.toFixed(4) + "%", "important");
}

const money = (value) => new Intl.NumberFormat("zh-TW", { maximumFractionDigits: 0 }).format(Number(value || 0));
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
let offerings = [];
let stories = [];
let incense = [];
let currentStory = 0;
let speaking = false;
let storyTimer = null;
let toastTimer = null;
let photoUploadToken = null;
let selectedPhotoFile = null;
let photoPreviewUrl = null;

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

const INCENSE_IMAGE_URL = "https://i.meee.com.tw/VJBIK72.webp";
const INCENSE_LIFETIME_MS = 8 * 60 * 60 * 1000;

function renderIncense() {
  const cutoff = Date.now() - INCENSE_LIFETIME_MS;
  incense = incense.filter(item => {
    const created = Date.parse(item.created_at || "");
    return Number.isFinite(created) && created >= cutoff;
  });
  $("incenseCount").textContent = money(incense.length);

  const stack = $("incenseVisualStack");
  if (!stack) return;

  // Lock the censer layer to the altar canvas; this prevents old CSS overrides
  // from shrinking the items or placing them behind the background.
  const mobile = window.matchMedia("(max-width:930px)").matches;
  stack.style.setProperty("position", "absolute", "important");
  stack.style.setProperty("left", "46.6%", "important");
  stack.style.setProperty("top", "65.8%", "important");
  stack.style.setProperty("width", mobile ? "19%" : "15%", "important");
  stack.style.setProperty("height", "21%", "important");
  stack.style.setProperty("z-index", "30", "important");
  stack.style.setProperty("display", "block", "important");
  stack.style.setProperty("overflow", "visible", "important");
  stack.replaceChildren();

  // Render both the supplied incense artwork and a visible CSS stick/smoke fallback.
  // The fallback is present immediately and is removed only after the artwork loads.
  incense.slice(0, 80).forEach((item, index) => {
    const column = index % 7;
    const row = Math.floor(index / 7);
    const wrapper = document.createElement("span");
    wrapper.className = "incense-item is-fallback";
    wrapper.style.setProperty("position", "absolute", "important");
    wrapper.style.setProperty("display", "block", "important");
    wrapper.style.setProperty("width", mobile ? "18px" : "22px", "important");
    wrapper.style.setProperty("height", "100%", "important");
    wrapper.style.setProperty("bottom", (Math.min(row, 8) * 2.8) + "%", "important");
    wrapper.style.setProperty("left", (12 + column * 12.6) + "%", "important");
    wrapper.style.setProperty("transform", "translateX(-50%)", "important");
    wrapper.style.setProperty("overflow", "visible", "important");

    const smoke = document.createElement("span");
    smoke.className = "incense-fallback-smoke";
    const stick = document.createElement("span");
    stick.className = "incense-fallback-stick";
    wrapper.append(smoke, stick);

    const image = document.createElement("img");
    image.className = "incense-layer";
    image.src = INCENSE_IMAGE_URL;
    image.alt = "";
    image.draggable = false;
    image.decoding = "async";
    image.style.setProperty("position", "absolute", "important");
    image.style.setProperty("display", "block", "important");
    image.style.setProperty("left", "50%", "important");
    image.style.setProperty("bottom", "0", "important");
    image.style.setProperty("width", "100%", "important");
    image.style.setProperty("height", "100%", "important");
    image.style.setProperty("object-fit", "contain", "important");
    image.style.setProperty("object-position", "center bottom", "important");
    image.style.setProperty("transform", "translateX(-50%)", "important");

    image.addEventListener("load", () => {
      if (image.naturalWidth > 0) wrapper.classList.remove("is-fallback");
    }, { once: true });
    image.addEventListener("error", () => {
      image.style.setProperty("display", "none", "important");
      wrapper.classList.add("is-fallback");
    }, { once: true });

    wrapper.append(image);
    stack.append(wrapper);
  });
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


function setReadButtonState(icon, label, ariaLabel) {
  const button = $("readToggle");
  const iconNode = button?.querySelector(".host-action-icon");
  const labelNode = button?.querySelector(".host-action-label");
  if (iconNode) iconNode.textContent = icon;
  if (labelNode) labelNode.textContent = label;
  if (button) {
    button.setAttribute("aria-label", ariaLabel);
    button.title = ariaLabel;
  }
}

function stopReading() {
  speaking = false;
  clearTimeout(storyTimer);
  storyTimer = null;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  setReadButtonState("▶", "朗誦", "開始朗誦");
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


function setCentralPhoto(url) {
  const image = $("centralMemorialPhoto");
  const placeholder = $("centralPhotoPlaceholder");
  if (url) {
    image.src = url;
    image.hidden = false;
    placeholder.hidden = true;
  } else {
    image.removeAttribute("src");
    image.hidden = true;
    placeholder.hidden = false;
  }
}

async function loadCentralPhoto() {
  const { data, error } = await supabase
    .from("memorial_settings")
    .select("setting_value")
    .eq("setting_key", "central_photo_url")
    .maybeSingle();
  if (error) throw error;
  setCentralPhoto(data?.setting_value || null);
}

function clearPhotoPreview(keepFileInput = false) {
  if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
  photoPreviewUrl = null;
  selectedPhotoFile = null;
  const preview = $("photoPreview");
  preview.removeAttribute("src");
  preview.hidden = true;
  $("photoPreviewPlaceholder").hidden = false;
  $("photoUploadButton").disabled = true;
  if (!keepFileInput) $("photoFileInput").value = "";
}

function resetPhotoDialog() {
  photoUploadToken = null;
  clearPhotoPreview();
  $("photoPassword").value = "";
  $("photoDialogStatus").textContent = "";
  $("photoAuthForm").hidden = false;
  $("photoUploadStage").hidden = true;
  $("photoUnlockButton").disabled = false;
  $("photoUnlockButton").textContent = "驗證並繼續";
  $("photoUploadButton").disabled = true;
  $("photoChooseButton").disabled = false;
}

$("openPhotoDialog").addEventListener("click", () => {
  resetPhotoDialog();
  $("photoDialog").showModal();
});

$("photoAuthForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const password = $("photoPassword").value;
  if (!password) return;
  const button = $("photoUnlockButton");
  button.disabled = true;
  button.textContent = "驗證中…";
  $("photoDialogStatus").textContent = "";
  try {
    const { data, error } = await supabase.functions.invoke("memorial-photo-manager", {
      body: { action: "unlock", password }
    });
    if (error) throw error;
    if (!data?.ok || !data?.token) throw new Error(data?.error || "密碼驗證失敗。");
    photoUploadToken = data.token;
    $("photoPassword").value = "";
    $("photoAuthForm").hidden = true;
    $("photoUploadStage").hidden = false;
    $("photoDialogStatus").textContent = "驗證成功，請選擇要更換的照片。";
  } catch (error) {
    console.error("Photo unlock failed:", error);
    $("photoDialogStatus").textContent = error?.message || "驗證失敗，請稍後再試。";
    button.disabled = false;
    button.textContent = "重新驗證";
  }
});

$("photoChooseButton").addEventListener("click", () => $("photoFileInput").click());

$("photoFileInput").addEventListener("change", () => {
  const file = $("photoFileInput").files?.[0];
  clearPhotoPreview(true);
  if (!file) return;
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) {
    $("photoDialogStatus").textContent = "僅支援 JPG、PNG 或 WebP 圖片。";
    $("photoFileInput").value = "";
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    $("photoDialogStatus").textContent = "照片不可超過 8 MB。";
    $("photoFileInput").value = "";
    return;
  }
  selectedPhotoFile = file;
  photoPreviewUrl = URL.createObjectURL(file);
  $("photoPreview").src = photoPreviewUrl;
  $("photoPreview").hidden = false;
  $("photoPreviewPlaceholder").hidden = true;
  $("photoDialogStatus").textContent = "已選擇：" + file.name;
  $("photoUploadButton").disabled = false;
});

$("photoUploadButton").addEventListener("click", async () => {
  if (!photoUploadToken || !selectedPhotoFile) return;
  const button = $("photoUploadButton");
  const choose = $("photoChooseButton");
  button.disabled = true;
  choose.disabled = true;
  button.textContent = "上傳中…";
  $("photoDialogStatus").textContent = "正在上傳並同步照片，請稍候。";
  try {
    const formData = new FormData();
    formData.append("action", "upload");
    formData.append("token", photoUploadToken);
    formData.append("photo", selectedPhotoFile);
    const response = await fetch(config.supabaseUrl + "/functions/v1/memorial-photo-manager", {
      method: "POST",
      headers: { apikey: config.supabaseKey },
      body: formData
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok || !data.url) {
      throw new Error(data.error || "照片上傳失敗，請稍後再試。");
    }
    setCentralPhoto(data.url);
    toast("逝者照片已更新，所有訪客都會看到新照片。");
    $("photoDialog").close();
  } catch (error) {
    console.error("Photo upload failed:", error);
    $("photoDialogStatus").textContent = error?.message || "照片上傳失敗，請稍後再試。";
    button.disabled = false;
    choose.disabled = false;
  } finally {
    button.textContent = "上傳並更新靈堂照片";
  }
});

$("photoDialog").addEventListener("close", resetPhotoDialog);

async function loadAll() {
  const [o, s, i] = await Promise.all([
    supabase.from("memorial_offerings").select("*").order("created_at", { ascending: false }).limit(500),
    supabase.from("memorial_stories").select("*").order("created_at", { ascending: true }).limit(500),
    supabase.from("memorial_incense").select("id,created_at").gte("created_at", new Date(Date.now() - INCENSE_LIFETIME_MS).toISOString()).order("created_at", { ascending: false }).limit(5000)
  ]);
  if (o.error) throw o.error;
  if (s.error) throw s.error;
  if (i.error) {
    console.warn("Incense history could not be loaded; live visual offerings remain available:", i.error);
    incense = [];
  } else {
    incense = i.data || [];
  }
  offerings = o.data || [];
  stories = s.data || [];
  renderOfferings();
  renderStory();
  renderIncense();
  await loadCentralPhoto();
}

$("incenseButton").addEventListener("click", async () => {
  const button = $("incenseButton");
  button.disabled = true;
  const label = button.querySelector(".action-copy b");
  const oldLabel = label?.textContent || "立即捻香";
  if (label) label.textContent = "敬香登記中…";

  // Paint the incense first so the visitor sees the offering without waiting for the network.
  const pending = {
    id: "local-" + (crypto.randomUUID?.() || Date.now()),
    created_at: new Date().toISOString(),
    localPending: true
  };
  incense.unshift(pending);
  renderIncense();

  try {
    const { error } = await supabase.from("memorial_incense").insert({});
    if (error) throw error;
    toast("已為故人敬上一炷清香。");
  } catch (error) {
    console.error("Incense database insert failed:", error);
    // Keep the visible local incense; explain that cross-device sync failed.
    toast("香火已顯示，但雲端登記未成功，請稍後再試。", true);
  } finally {
    button.disabled = false;
    if (label) label.textContent = oldLabel;
  }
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
  setReadButtonState("Ⅱ", "停止", "停止朗誦");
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
  .on("postgres_changes", { event: "*", schema: "public", table: "memorial_settings", filter: "setting_key=eq.central_photo_url" }, payload => {
    if (payload.new?.setting_value) setCentralPhoto(payload.new.setting_value);
  })
  .on("postgres_changes", { event: "INSERT", schema: "public", table: "memorial_incense" }, payload => {
    const localIndex = incense.findIndex(item =>
      item.localPending &&
      Math.abs(Date.parse(item.created_at) - Date.parse(payload.new.created_at)) < 15000
    );
    if (localIndex >= 0) {
      incense[localIndex] = payload.new;
    } else if (!incense.some(item => item.id === payload.new.id)) {
      incense.unshift(payload.new);
    }
    renderIncense();
  })
  .subscribe();

loadAll().catch(error => {
  console.error(error);
  toast("雲端資料載入失敗，請確認資料庫設定。", true);
});


// Remove incense offerings from the live display as each reaches the eight-hour limit.
setInterval(renderIncense, 60 * 1000);
