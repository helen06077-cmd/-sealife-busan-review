/* v111: 영 · 중 · 일 화면에서 영문 이름이 없는 식당 · 카페(켤 때 받는 최신 목록에 새로 생긴 곳 포함)를 한글 그대로 두지 않는다.
   국어의 로마자 표기법 기본 표(받침 이어 읽기 같은 소리 규칙은 뺌). 'OO점' → '(OO)', '본점' → '(Main)' */
window.ADG_ROMA = (() => {
  const I = "g kk n d tt r m b pp s ss  j jj ch k t p h".split(" "), V = "a ae ya yae eo e yeo ye o wa wae oe yo u wo we wi yu eu ui i".split(" "), F = ["", "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "l", "l", "l", "p", "l", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "p", "t"];
  const BR = { "스타벅스": "Starbucks", "쿠우쿠우": "Kuukuu", "투썸플레이스": "A Twosome Place", "이디야": "Ediya", "빕스": "VIPS", "카페": "Cafe" };
  const ro = w => { let o = ""; for (const ch of w) { const c = ch.charCodeAt(0) - 0xac00; if (c < 0 || c > 11171) { o += ch; continue; } o += I[c / 588 | 0] + V[(c % 588) / 28 | 0] + F[c % 28]; } return o; };
  const word = w => BR[w] || (/[가-힣]/.test(w) ? ro(w).replace(/^./, c => c.toUpperCase()) : w);
  return n => { if (!n || !/[가-힣]/.test(n)) return n; let br = "", m;
    if ((m = /\s(\S*?)본점$/.exec(n))) { br = m[1] ? word(m[1]) + " Main" : "Main"; n = n.slice(0, m.index); }
    else if ((m = /\s(\S+)점$/.exec(n))) { br = word(m[1]); n = n.slice(0, m.index); }
    return n.split(/\s+/).map(word).join(" ") + (br ? ` (${br})` : ""); };
})();
