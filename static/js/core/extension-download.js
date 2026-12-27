const select = document.getElementById("extension-tool");
const download = document.getElementById("extension-download");
function updateDownload() {
  download.href = select.selectedOptions[0].dataset.download;
}
select.addEventListener("change", updateDownload);
updateDownload();
