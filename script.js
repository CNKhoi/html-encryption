const tabButtons = document.querySelectorAll("[data-tab]");
const tabPanels = document.querySelectorAll("[data-panel]");
const statusMessage = document.getElementById("status-message");

const encodeInput = document.getElementById("encode-input");
const encodeOutput = document.getElementById("encode-output");
const decodeInput = document.getElementById("decode-input");
const decodeOutput = document.getElementById("decode-output");
const decodePreview = document.getElementById("decode-preview");

function setStatus(message) {
  statusMessage.textContent = message;
}

function switchTab(tabName) {
  tabButtons.forEach((button) => {
    const isActive = button.dataset.tab === tabName;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-selected", String(isActive));
  });

  tabPanels.forEach((panel) => {
    const isActive = panel.dataset.panel === tabName;
    panel.classList.toggle("is-active", isActive);
    panel.hidden = !isActive;
  });

  setStatus("");
}

function decodeEntityHtml(value) {
  const container = document.createElement("textarea");
  container.innerHTML = value;
  return container.value;
}

function utf8ToBase64(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";

  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary);
}

function base64ToUtf8(value) {
  const binary = atob(value);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function buildRunnableHtml(value) {
  const encoded = utf8ToBase64(value);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Encoded HTML</title>
</head>
<body>
  <script>
    (() => {
      const encoded = "${encoded}";
      const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
      const html = new TextDecoder().decode(bytes);
      document.open();
      document.write(html);
      document.close();
    })();
  <\/script>
</body>
</html>`;
}

function extractEncodedPayload(value) {
  const match = value.match(/const encoded = "([A-Za-z0-9+/=]+)";/);
  return match ? match[1] : "";
}

function decodeInputValue(value) {
  const source = value.trim();

  if (!source) {
    return "";
  }

  const wrappedPayload = extractEncodedPayload(source);

  if (wrappedPayload) {
    return base64ToUtf8(wrappedPayload);
  }

  if (source.includes("&lt;") || source.includes("&#")) {
    return decodeEntityHtml(source);
  }

  return source;
}

function getPreviewPlaceholder() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      font-family: Arial, sans-serif;
      color: #5a6170;
      background: linear-gradient(135deg, #fff8f1 0%, #f3f8f6 100%);
    }
    .placeholder {
      padding: 24px;
      text-align: center;
      border: 1px dashed rgba(29, 36, 51, 0.2);
      border-radius: 16px;
      background: rgba(255, 255, 255, 0.72);
    }
  </style>
</head>
<body>
  <div class="placeholder">Decode xong thi web se hien o day.</div>
</body>
</html>`;
}

function renderDecodedPreview(value) {
  decodePreview.srcdoc = value && value.trim() ? value : getPreviewPlaceholder();
}

function openPreviewInNewTab(value) {
  if (!value.trim()) {
    setStatus("Chua co noi dung de mo thanh web.");
    return;
  }

  const blob = new Blob([value], { type: "text/html" });
  const previewUrl = URL.createObjectURL(blob);
  window.open(previewUrl, "_blank", "noopener,noreferrer");
  setTimeout(() => URL.revokeObjectURL(previewUrl), 60000);
  setStatus("Da mo web o tab moi.");
}

async function copyText(value, successMessage) {
  if (!value) {
    setStatus("Chua co du lieu de copy.");
    return;
  }

  try {
    await navigator.clipboard.writeText(value);
    setStatus(successMessage);
  } catch (error) {
    setStatus("Khong the copy tu dong. Hay copy thu cong tu o ket qua.");
  }
}

tabButtons.forEach((button) => {
  button.addEventListener("click", () => switchTab(button.dataset.tab));
});

document.getElementById("encode-run").addEventListener("click", () => {
  if (!encodeInput.value.trim()) {
    encodeOutput.value = "";
    setStatus("Nhap HTML truoc khi encode.");
    return;
  }

  encodeOutput.value = buildRunnableHtml(encodeInput.value);
  setStatus("Da tao file index.html da encode va chay duoc.");
});

document.getElementById("encode-open").addEventListener("click", () => {
  const runnableHtml = encodeOutput.value || (encodeInput.value.trim() ? buildRunnableHtml(encodeInput.value) : "");

  if (!runnableHtml) {
    setStatus("Chua co noi dung de mo.");
    return;
  }

  encodeOutput.value = runnableHtml;
  openPreviewInNewTab(runnableHtml);
});

document.getElementById("decode-run").addEventListener("click", () => {
  decodeOutput.value = decodeInputValue(decodeInput.value);
  renderDecodedPreview(decodeOutput.value);
  setStatus("Da decode HTML va render web.");
});

document.getElementById("decode-open").addEventListener("click", () => {
  const decodedValue = decodeOutput.value || decodeInputValue(decodeInput.value);
  decodeOutput.value = decodedValue;
  renderDecodedPreview(decodedValue);
  openPreviewInNewTab(decodedValue);
});

document.getElementById("encode-copy").addEventListener("click", () => {
  copyText(encodeOutput.value, "Da copy ket qua encode.");
});

document.getElementById("decode-copy").addEventListener("click", () => {
  copyText(decodeOutput.value, "Da copy ket qua decode.");
});

document.getElementById("encode-clear").addEventListener("click", () => {
  encodeInput.value = "";
  encodeOutput.value = "";
  setStatus("Da xoa noi dung tab encode.");
});

document.getElementById("decode-clear").addEventListener("click", () => {
  decodeInput.value = "";
  decodeOutput.value = "";
  renderDecodedPreview("");
  setStatus("Da xoa noi dung tab decode.");
});

encodeInput.addEventListener("input", () => {
  if (!encodeInput.value.trim()) {
    encodeOutput.value = "";
    setStatus("");
  }
});

decodeInput.addEventListener("input", () => {
  if (!decodeInput.value.trim()) {
    decodeOutput.value = "";
    renderDecodedPreview("");
    setStatus("");
  }
});

renderDecodedPreview("");
