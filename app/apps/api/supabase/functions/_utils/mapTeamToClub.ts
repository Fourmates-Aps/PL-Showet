// Team ID to Club enum mapping

export const mapTeamToClub = (team: unknown) => {
  if (typeof team !== "string") {
    return null;
  }

  switch (team) {
    case "df0b6a918ab3":
      return "ARS";
    case "f353cd814984":
      return "AVL";
    case "3a5a0c97dac2":
      return "BOU";
    case "78cf2043be96":
      return "BRE";
    case "5ca9b8f7ca77":
      return "BHA";
    case "d62403480321":
      return "BUR";
    case "57607a088495":
      return "CHE";
    case "5b2677c8ca22":
      return "CRY";
    case "6a28b5ef699c":
      return "EVE";
    case "64c0b894658c":
      return "FUL";
    case "0a38b8ca350f":
      return "IPS";
    case "5h89a1bv312l":
      return "LEE";
    case "1c6c99f24ea6":
      return "LEI";
    case "eef78964ad70":
      return "LIV";
    case "056e272ca3a8":
      return "LUT";
    case "9c9954a9f8d1":
      return "MCI";
    case "fdd303697e75":
      return "MUN";
    case "1d1f5b4d29be":
      return "NEW";
    case "37fe48abadd1":
      return "NFO";
    case "d42bed641957":
      return "SHU";
    case "ceaa63c53782":
      return "SOU";
    // case "XXXXXXX
    // return : "STO"
    case "8x12u5rc641h":
      return "SUN";
    case "761b2e9a4266":
      return "TOT";
    //case "XXXXXXX
    // return : "WAT"
    case "c8fb11191ddf":
      return "WHU";
    case "9c137d626980":
      return "WOL";
    default:
      return null;
  }
};
