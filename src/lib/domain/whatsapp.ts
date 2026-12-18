export interface WhatsAppCheckResult {
  valid: boolean;
  normalized: string;
  display: string;
  carrier: string | null;
  error: string | null;
}

const CARRIER_BY_PREFIX: { prefix: string; carrier: string }[] = [
  { prefix: "0811", carrier: "Telkomsel Halo" },
  { prefix: "0812", carrier: "Telkomsel" },
  { prefix: "0813", carrier: "Telkomsel" },
  { prefix: "0821", carrier: "Telkomsel" },
  { prefix: "0822", carrier: "Telkomsel" },
  { prefix: "0823", carrier: "Telkomsel" },
  { prefix: "0851", carrier: "Telkomsel / by.U" },
  { prefix: "0852", carrier: "Telkomsel" },
  { prefix: "0853", carrier: "Telkomsel" },
  { prefix: "0814", carrier: "Indosat Ooredoo" },
  { prefix: "0815", carrier: "Indosat Ooredoo" },
  { prefix: "0816", carrier: "Indosat Ooredoo" },
  { prefix: "0855", carrier: "Indosat Ooredoo" },
  { prefix: "0856", carrier: "Indosat IM3" },
  { prefix: "0857", carrier: "Indosat IM3" },
  { prefix: "0858", carrier: "Indosat IM3" },
  { prefix: "0817", carrier: "XL Axiata" },
  { prefix: "0818", carrier: "XL Axiata" },
  { prefix: "0819", carrier: "XL Axiata" },
  { prefix: "0859", carrier: "XL Axiata" },
  { prefix: "0877", carrier: "XL Axiata" },
  { prefix: "0878", carrier: "XL Axiata" },
  { prefix: "0831", carrier: "AXIS" },
  { prefix: "0832", carrier: "AXIS" },
  { prefix: "0833", carrier: "AXIS" },
  { prefix: "0838", carrier: "AXIS" },
  { prefix: "0895", carrier: "Tri (3)" },
  { prefix: "0896", carrier: "Tri (3)" },
  { prefix: "0897", carrier: "Tri (3)" },
  { prefix: "0898", carrier: "Tri (3)" },
  { prefix: "0899", carrier: "Tri (3)" },
  { prefix: "0881", carrier: "Smartfren" },
  { prefix: "0882", carrier: "Smartfren" },
  { prefix: "0883", carrier: "Smartfren" },
  { prefix: "0884", carrier: "Smartfren" },
  { prefix: "0885", carrier: "Smartfren" },
  { prefix: "0886", carrier: "Smartfren" },
  { prefix: "0887", carrier: "Smartfren" },
  { prefix: "0888", carrier: "Smartfren" },
  { prefix: "0889", carrier: "Smartfren" },
];

function isDummyPattern(localDigits: string): boolean {
  const body = localDigits.slice(4);
  if (body.length < 6) return true;
  if (/^(\d)\1+$/.test(body)) return true;
  if (/^(\d\d)\1{2,}$/.test(body)) return true;
  if ("01234567890123".includes(body) || "98765432109876".includes(body)) {
    return true;
  }
  return false;
}

export function validateIndonesianWhatsApp(raw: string): WhatsAppCheckResult {
  const digits = raw.replace(/\D/g, "");
  let local = "";

  if (digits.startsWith("628")) {
    local = `0${digits.slice(2)}`;
  } else if (digits.startsWith("08")) {
    local = digits;
  } else if (digits.startsWith("8") && digits.length >= 9 && digits.length <= 12) {
    local = `0${digits}`;
  } else {
    return {
      valid: false,
      normalized: "",
      display: raw.trim(),
      carrier: null,
      error:
        "Nomor WhatsApp harus format Indonesia yang diawali 08 atau +628.",
    };
  }

  if (local.length < 10 || local.length > 13) {
    return {
      valid: false,
      normalized: "",
      display: local,
      carrier: null,
      error: "Panjang nomor WhatsApp Indonesia harus 10–13 digit (contoh: 0812xxxxxxxx).",
    };
  }

  const prefix4 = local.slice(0, 4);
  const match = CARRIER_BY_PREFIX.find((c) => c.prefix === prefix4);
  if (!match) {
    return {
      valid: false,
      normalized: "",
      display: local,
      carrier: null,
      error: `Prefiks ${prefix4} tidak terdaftar sebagai operator seluler Indonesia.`,
    };
  }

  if (isDummyPattern(local)) {
    return {
      valid: false,
      normalized: "",
      display: local,
      carrier: null,
      error: "Nomor WhatsApp terdeteksi tidak valid / angka acak. Gunakan nomor aktif.",
    };
  }

  return {
    valid: true,
    normalized: `62${local.slice(1)}`,
    display: local,
    carrier: match.carrier,
    error: null,
  };
}
