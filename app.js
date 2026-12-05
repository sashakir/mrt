const manifest = window.__MRI_MANIFEST__;

if (!manifest || !Array.isArray(manifest.studies) || manifest.studies.length === 0) {
  throw new Error("MRI manifest is missing or empty.");
}

const studyTabs = document.getElementById("study-tabs");
const studyMeta = document.getElementById("study-meta");
const seriesList = document.getElementById("series-list");
const seriesTitle = document.getElementById("series-title");
const imageMeta = document.getElementById("image-meta");
const viewerImage = document.getElementById("viewer-image");
const canvasWrap = document.querySelector(".canvas-wrap");
const sliceSlider = document.getElementById("slice-slider");
const sliceLabel = document.getElementById("slice-label");
const prevButton = document.getElementById("prev-button");
const nextButton = document.getElementById("next-button");

const studies = manifest.studies;

function studyIndexFromHash() {
  const id = decodeURIComponent(window.location.hash.slice(1));
  const index = studies.findIndex((study) => study.id === id);
  return index >= 0 ? index : studies.length - 1; // newest study by default
}

let currentStudyIndex = studyIndexFromHash();
let currentSeriesIndex = 0;
let currentImageIndex = 0;

function currentStudy() {
  return studies[currentStudyIndex];
}

function formatDate(iso) {
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}.${m}.${y}` : iso;
}

function selectStudy(index) {
  if (index === currentStudyIndex) {
    return;
  }
  currentStudyIndex = index;
  currentSeriesIndex = 0;
  currentImageIndex = 0;
  history.replaceState(null, "", `#${encodeURIComponent(currentStudy().id)}`);
  render();
}

function renderStudyTabs() {
  studyTabs.innerHTML = "";
  studies.forEach((study, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "study-tab";
    button.textContent = formatDate(study.date);
    button.title = study.description || study.date;
    button.setAttribute("aria-pressed", String(index === currentStudyIndex));
    button.addEventListener("click", () => selectStudy(index));
    studyTabs.appendChild(button);
  });

  const study = currentStudy();
  const parts = [study.description, `${study.series.length} series`].filter(Boolean);
  studyMeta.textContent = parts.join(" • ");
}

function renderSeriesList() {
  seriesList.innerHTML = "";
  currentStudy().series.forEach((series, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "series-button";
    if (index === currentSeriesIndex) {
      button.classList.add("active");
    }
    const title = document.createElement("strong");
    title.textContent = series.seriesDescription;
    const count = document.createElement("span");
    const number = series.seriesNumber != null ? `#${series.seriesNumber} · ` : "";
    count.textContent = `${number}${series.imageCount} images`;
    button.append(title, count);
    button.addEventListener("click", () => {
      currentSeriesIndex = index;
      currentImageIndex = 0;
      render();
    });
    seriesList.appendChild(button);
  });
  seriesList.querySelector(".active")?.scrollIntoView({ block: "nearest" });
}

function metaPill(label, value) {
  const item = document.createElement("div");
  item.className = "meta-pill";
  item.textContent = `${label}: ${value}`;
  return item;
}

function renderImage() {
  const series = currentStudy().series[currentSeriesIndex];
  const image = series.images[currentImageIndex];

  seriesTitle.textContent = series.seriesDescription;
  viewerImage.src = image.path;
  viewerImage.alt = `${series.seriesDescription} slice ${currentImageIndex + 1}`;

  imageMeta.innerHTML = "";
  imageMeta.appendChild(metaPill("Date", formatDate(currentStudy().date)));
  imageMeta.appendChild(metaPill("Size", `${series.columns} × ${series.rows}`));
  imageMeta.appendChild(metaPill("Slice", `${currentImageIndex + 1} / ${series.imageCount}`));

  sliceSlider.min = "1";
  sliceSlider.max = String(series.imageCount);
  sliceSlider.value = String(currentImageIndex + 1);
  sliceLabel.textContent = `Instance ${image.instanceNumber ?? currentImageIndex + 1}`;

  prevButton.disabled = currentImageIndex === 0;
  nextButton.disabled = currentImageIndex === series.imageCount - 1;
}

function render() {
  renderStudyTabs();
  renderSeriesList();
  renderImage();
}

function stepSlice(direction) {
  const series = currentStudy().series[currentSeriesIndex];
  const nextIndex = Math.min(Math.max(currentImageIndex + direction, 0), series.imageCount - 1);
  if (nextIndex !== currentImageIndex) {
    currentImageIndex = nextIndex;
    renderImage();
  }
}

function stepSeries(direction) {
  const count = currentStudy().series.length;
  currentSeriesIndex = (currentSeriesIndex + direction + count) % count;
  currentImageIndex = 0;
  render();
}

sliceSlider.addEventListener("input", () => {
  currentImageIndex = Number(sliceSlider.value) - 1;
  renderImage();
});

prevButton.addEventListener("click", () => stepSlice(-1));
nextButton.addEventListener("click", () => stepSlice(1));

canvasWrap.addEventListener(
  "wheel",
  (event) => {
    if (event.deltaY === 0) {
      return;
    }
    event.preventDefault();
    stepSlice(event.deltaY > 0 ? 1 : -1);
  },
  { passive: false }
);

window.addEventListener("keydown", (event) => {
  if (event.target instanceof HTMLInputElement && event.target !== sliceSlider) {
    return;
  }
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    stepSlice(-1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    stepSlice(1);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    stepSeries(-1);
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    stepSeries(1);
  }
});

window.addEventListener("hashchange", () => {
  const index = studyIndexFromHash();
  if (index !== currentStudyIndex) {
    currentStudyIndex = index;
    currentSeriesIndex = 0;
    currentImageIndex = 0;
    render();
  }
});

render();
