// The blue focus outline is for people using the keyboard. The app also gives
// buttons the focus by itself (so Enter answers a card), and the browser would
// draw the outline then too, coming and going with the window. So the outline
// of buttons only shows once a key has moved the focus (see styles.css).
const root = document.documentElement;
addEventListener("keydown", (e) => { if (/^(Tab|Arrow|Home$|End$|Page)/.test(e.key)) root.dataset.keys = ""; }, true);
addEventListener("pointerdown", () => { delete root.dataset.keys; }, true);
