import fs from "node:fs";
import sharp from "sharp";

const urls = {
  "hff-og": "https://image.api.playstation.com/vulcan/ap/rnd/202612/0313/2e6cd70c22fac68b8ac602ea7f44b4bf1d5f79007d7a1ae2.png?h=1920",
  "hff-a": "https://image.api.playstation.com/vulcan/ap/rnd/202602/2414/cee9b1f4c4e68b0a6a0579eec34888a69a1082194b109a42.png?h=1920",
  "hff-b": "https://image.api.playstation.com/vulcan/ap/rnd/202612/0313/ce86b82785e76620e82aa6d48ed61b6358b2687b01e98f7c.png?h=1920",
  "hff-c": "https://image.api.playstation.com/vulcan/ap/rnd/202612/0313/f11c26b7211d1db5d34d600d9d5f357fb9190fa625c24785.jpg?h=1920",
  "pa-og": "https://image.api.playstation.com/vulcan/ap/rnd/202405/0904/5a7cc905a82c67bca58a6fde83e19d22fe01865d78add83b.png?h=1920",
};

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

for (const [key, url] of Object.entries(urls)) {
  const file = `.cache/verify-${key}.img`;
  if (!fs.existsSync(file)) {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) {
      console.log(key, "HTTP", res.status);
      continue;
    }
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  const meta = await sharp(file).metadata();
  await sharp(file).resize({ width: 360 }).png().toFile(`.cache/verify-${key}.png`);
  console.log(key, `${meta.width}x${meta.height}`, `${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
}
