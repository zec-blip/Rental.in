const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

const pages = {
  "human-fall-flat": "https://www.playstation.com/en-us/games/human-fall-flat/",
  "party-animals": "https://www.playstation.com/en-us/games/party-animals/",
};

for (const [key, url] of Object.entries(pages)) {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  const html = await res.text();
  console.log(`== ${key} ${res.status} len=${html.length}`);
  for (const re of [
    /<meta[^>]+og:image[^>]+>/g,
    /<meta[^>]+og:title[^>]+>/g,
  ]) {
    const found = [...new Set(html.match(re) || [])];
    console.log(found.slice(0, 4).join("\n"));
  }
  const urls = [
    ...new Set(
      (html.match(/https:\/\/image\.api\.playstation\.com[^"'\s\\&#]+/g) || []).filter(
        (u) => !u.includes("/grc/")
      )
    ),
  ];
  console.log("assets:");
  console.log(urls.slice(0, 12).join("\n"));
}
