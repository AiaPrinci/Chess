const aside = document.getElementById("about-me");
const closebtn = document.getElementById("x");
const menuX = document.getElementById("menu");

closebtn.addEventListener("click", () => {
  aside.style.transform = "translateX(-525px)"
});
menuX.addEventListener("click", () => {
  aside.style.transform = "translateX(0px)"
});

(() => {
  const chessBoard = document.getElementById("chess_board");

  let board = Array(65).fill(null);
  const moved = { wK:false, bK:false, wR1:false, wR2:false, bR1:false, bR2:false };
  let whiteToMove = true;
  let enPassant = null;
  let lastMove = null;

  const idxToRC = (idx) => { const z = idx - 1; return { r: Math.floor(z/8), c: z % 8 }; };
  const rcToIdx = (r,c) => r*8 + c + 1;
  const inBounds = (r,c) => r >= 0 && r < 8 && c >= 0 && c < 8;

  const isWhitePiece = p => p && p[0] === 'w';
  const isBlackPiece = p => p && p[0] === 'b';

  function initBoardArray() {
    board.fill(null);
    board[1] = 'br'; board[2] = 'bn'; board[3] = 'bb'; board[4] = 'bq';
    board[5] = 'bk'; board[6] = 'bb'; board[7] = 'bn'; board[8] = 'br';
    for (let i = 9; i <= 16; i++) board[i] = 'bp';
    for (let i = 17; i <= 48; i++) board[i] = null;
    for (let i = 49; i <= 56; i++) board[i] = 'wp';
    board[57] = 'wr'; board[58] = 'wn'; board[59] = 'wb'; board[60] = 'wq';
    board[61] = 'wk'; board[62] = 'wb'; board[63] = 'wn'; board[64] = 'wr';

    moved.wK = moved.bK = false;
    moved.wR1 = moved.wR2 = moved.bR1 = moved.bR2 = false;
    whiteToMove = true;
    enPassant = null;
    lastMove = null;
  }

  function render() {
    chessBoard.innerHTML = '';
    let id = 1;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = document.createElement('div');
        sq.className = ((r + c) % 2 === 0) ? 'white_box' : 'dark_box';
        sq.dataset.idx = id;
        if (board[id]) {
          const img = document.createElement('img');
          img.src = `./${board[id]}.png`;
          img.className = 'pieces';
          img.dataset.code = board[id];
          img.draggable = false;
          sq.appendChild(img);
        }
        chessBoard.appendChild(sq);
        id++;
      }
    }
  }

  function pseudoMoves(fromIdx) {
    const p = board[fromIdx]; if (!p) return [];
    const white = isWhitePiece(p);
    const type = p[1];
    const { r, c } = idxToRC(fromIdx);
    const outs = [];

    if (type === 'p') {
      const dir = white ? -1 : 1;
      const oneR = r + dir;
      if (inBounds(oneR, c) && !board[rcToIdx(oneR, c)]) {
        outs.push(rcToIdx(oneR, c));
        const startRow = white ? 6 : 1;
        if (r === startRow) {
          const twoR = r + dir*2;
          if (inBounds(twoR, c) && !board[rcToIdx(twoR, c)]) outs.push(rcToIdx(twoR, c));
        }
      }
      for (const dc of [-1,1]) {
        const nr = r + dir, nc = c + dc;
        if (!inBounds(nr,nc)) continue;
        const idx = rcToIdx(nr,nc);
        if (board[idx] && (white ? isBlackPiece(board[idx]) : isWhitePiece(board[idx]))) outs.push(idx);
        if (enPassant && idx === enPassant) outs.push(idx);
      }
    }

    if (type === 'n') {
      const deltas = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
      for (const [dr,dc] of deltas){
        const nr=r+dr, nc=c+dc;
        if (!inBounds(nr,nc)) continue;
        const idx = rcToIdx(nr,nc);
        if (!board[idx] || (white ? isBlackPiece(board[idx]) : isWhitePiece(board[idx]))) outs.push(idx);
      }
    }

    if (type === 'b' || type === 'r' || type === 'q') {
      const dirs = [];
      if (type === 'b' || type === 'q') dirs.push(...[[-1,-1],[-1,1],[1,-1],[1,1]]);
      if (type === 'r' || type === 'q') dirs.push(...[[-1,0],[1,0],[0,-1],[0,1]]);
      for (const [dr,dc] of dirs){
        let nr = r+dr, nc = c+dc;
        while (inBounds(nr,nc)){
          const idx = rcToIdx(nr,nc);
          if (!board[idx]) { outs.push(idx); nr+=dr; nc+=dc; continue; }
          if (white ? isBlackPiece(board[idx]) : isWhitePiece(board[idx])) outs.push(idx);
          break;
        }
      }
    }

    if (type === 'k') {
      for (let dr=-1; dr<=1; dr++) for (let dc=-1; dc<=1; dc++){
        if (dr===0 && dc===0) continue;
        const nr = r+dr, nc = c+dc;
        if (!inBounds(nr,nc)) continue;
        const idx = rcToIdx(nr,nc);
        if (!board[idx] || (white ? isBlackPiece(board[idx]) : isWhitePiece(board[idx]))) outs.push(idx);
      }

      if (white && !moved.wK && r===7 && c===4) {
        if (!moved.wR2 && !board[rcToIdx(7,5)] && !board[rcToIdx(7,6)]) outs.push(rcToIdx(7,6));
        if (!moved.wR1 && !board[rcToIdx(7,3)] && !board[rcToIdx(7,2)] && !board[rcToIdx(7,1)]) outs.push(rcToIdx(7,2));
      }
      if (!white && !moved.bK && r===0 && c===4) {
        if (!moved.bR2 && !board[rcToIdx(0,5)] && !board[rcToIdx(0,6)]) outs.push(rcToIdx(0,6));
        if (!moved.bR1 && !board[rcToIdx(0,3)] && !board[rcToIdx(0,2)] && !board[rcToIdx(0,1)]) outs.push(rcToIdx(0,2));
      }
    }

    return outs;
  }

  function knightAttack(from) { 
    const {r,c}=idxToRC(from); 
    const deltas=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]; 
    const out=[]; 
    
    for(const [dr,dc] of deltas) {
      const nr=r+dr,nc=c+dc; 
      if(inBounds(nr,nc)) out.push(rcToIdx(nr,nc)); 
    } 
    return out; 
  }
  function kingAttack(from) { 
    const {r,c}=idxToRC(from); 
    const out=[]; 
    for(let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++) {
      if(dr===0&&dc===0) continue;
      const nr=r+dr,nc=c+dc;
      if(inBounds(nr,nc)) out.push(rcToIdx(nr,nc));
    }
    return out; 
  }
  function slidingAttackOnBoard(from,deltas,B) { 
    const b=B||board; 
    const {r,c}=idxToRC(from); 
    const out=[]; 
    for(const [dr,dc] of deltas) { 
      let nr=r+dr,nc=c+dc; 
      while(inBounds(nr,nc)) { 
        const idx=rcToIdx(nr,nc); 
        out.push(idx); 
        if(b[idx]) break; 
        nr+=dr; nc+=dc; 
      } 
    } 
    return out; 
  }
  function isSquareAttackedOnBoard(targetIdx, byWhite, B) { 
    const b=B||board; 
    for(let i=1;i<=64;i++) { 
      const pc=b[i]; 
      if(!pc) continue; 
      if(byWhite && pc[0]!=='w') continue; 
      if(!byWhite && pc[0]!=='b') continue; 
      const t=pc[1]; 
      if(t==='p'){ 
        const {r,c}=idxToRC(i); 
        const dir=pc[0]==='w'?-1:1; 
        for(const dc of [-1,1]) { 
          const nr=r+dir,nc=c+dc; 
          if(inBounds(nr,nc) && rcToIdx(nr,nc)===targetIdx) return true; 
        } 
      } 
      else if(t==='n') {
        if(knightAttack(i).includes(targetIdx)) return true; 
      } 
      else if(t==='k') { 
        if(kingAttack(i).includes(targetIdx)) return true; 
      } 
      else if(t==='b') { 
        if(slidingAttackOnBoard(i, [[-1,-1],[-1,1],[1,-1],[1,1]], b).includes(targetIdx)) return true; 
      } 
      else if(t==='r') { 
        if(slidingAttackOnBoard(i, [[-1,0],[1,0],[0,-1],[0,1]], b).includes(targetIdx)) return true; 
      } 
      else if(t==='q'){ 
        if(slidingAttackOnBoard(i, [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]], b).includes(targetIdx)) return true; 
      } 
    } 
    return false; 
  }
  function findKing(white, B) { 
    const b=B||board; 
    for(let i=1;i<=64;i++) if(b[i]===(white?'wk':'bk')) return i; 
    return null; 
  }

  function simulateMove(from,to,B,movedFlags,ep){
    const nb = B.slice(); const nf = Object.assign({}, movedFlags); let newEP = null;
    const piece = nb[from]; if(!piece) return {nb,nf,newEP};
    const isWhite = piece[0]==='w';
    if (piece[1]==='p' && ep && to===ep && !nb[to]) {
      const { r,c } = idxToRC(to);
      const capIdx = rcToIdx(r + (isWhite?1:-1), c);
      nb[capIdx] = null;
    }
    if (piece[1]==='k' && Math.abs(idxToRC(from).c - idxToRC(to).c)===2) {
      if (piece==='wk'){
        if (to===rcToIdx(7,6)){ nb[rcToIdx(7,5)] = nb[rcToIdx(7,7)]; nb[rcToIdx(7,7)] = null; nf.wK=true; nf.wR2=true; }
        if (to===rcToIdx(7,2)){ nb[rcToIdx(7,3)] = nb[rcToIdx(7,0)]; nb[rcToIdx(7,0)] = null; nf.wK=true; nf.wR1=true; }
      } else {
        if (to===rcToIdx(0,6)){ nb[rcToIdx(0,5)] = nb[rcToIdx(0,7)]; nb[rcToIdx(0,7)] = null; nf.bK=true; nf.bR2=true; }
        if (to===rcToIdx(0,2)){ nb[rcToIdx(0,3)] = nb[rcToIdx(0,0)]; nb[rcToIdx(0,0)] = null; nf.bK=true; nf.bR1=true; }
      }
    }
    nb[to] = nb[from]; nb[from] = null;
    if(piece[1]==='p'){ const { r } = idxToRC(to); if((isWhite&&r===0)||(!isWhite&&r===7)) nb[to] = piece[0]+'q'; }
    if(piece==='wk') nf.wK=true; if(piece==='bk') nf.bK=true;
    if(piece==='wr' && from===57) nf.wR1=true; if(piece==='wr' && from===64) nf.wR2=true;
    if(piece==='br' && from===1) nf.bR1=true; if(piece==='br' && from===8) nf.bR2=true;
    if(piece[1]==='p' && Math.abs(idxToRC(from).r - idxToRC(to).r)===2) {
      const epRow = (idxToRC(from).r + idxToRC(to).r)/2;
      newEP = rcToIdx(epRow, idxToRC(from).c);
    } else newEP = null;
    return { nb, nf, newEP };
  }

  function legalMoves(from){
    const pseudos = pseudoMoves(from);
    const piece = board[from];
    if(!piece) return [];
    const white = isWhitePiece(piece);
    const legal = [];
    for(const to of pseudos){
      const { nb, nf, newEP } = simulateMove(from, to, board, moved, enPassant);
      const kingPos = findKing(white, nb);
      if(!kingPos) continue;
      if(!isSquareAttackedOnBoard(kingPos, !white, nb)) legal.push(to);
    }
    return legal;
  }

  function allLegalMovesForSide(white){
    const moves=[];
    for(let i=1;i<=64;i++){
      const p = board[i];
      if(!p) continue;
      if((white && p[0]==='w') || (!white && p[0]==='b')){
        const lm = legalMoves(i);
        for(const to of lm) moves.push({from:i,to});
      }
    }
    return moves;
  }

  function applyMove(from,to){
    const piece = board[from];
    if(!piece) return;
    if(piece[1]==='p' && enPassant && to===enPassant && !board[to]){
      const { r,c } = idxToRC(to);
      const capIdx = rcToIdx(r + (piece[0]==='w'?1:-1), c);
      board[capIdx] = null;
    }
    if(piece[1]==='k' && Math.abs(idxToRC(from).c - idxToRC(to).c)===2){
      if(piece==='wk'){
        if(to===rcToIdx(7,6)){ board[rcToIdx(7,5)] = board[rcToIdx(7,7)]; board[rcToIdx(7,7)] = null; moved.wR2=true; }
        if(to===rcToIdx(7,2)){ board[rcToIdx(7,3)] = board[rcToIdx(7,0)]; board[rcToIdx(7,0)] = null; moved.wR1=true; }
      } else {
        if(to===rcToIdx(0,6)){ board[rcToIdx(0,5)] = board[rcToIdx(0,7)]; board[rcToIdx(0,7)] = null; moved.bR2=true; }
        if(to===rcToIdx(0,2)){ board[rcToIdx(0,3)] = board[rcToIdx(0,0)]; board[rcToIdx(0,0)] = null; moved.bR1=true; }
      }
    }
    board[to] = board[from];
    board[from] = null;
    if(piece[1]==='p'){
      const { r } = idxToRC(to);
      if((piece[0]==='w' && r===0) || (piece[0]==='b' && r===7)) board[to] = piece[0]+'q';
    }
    if(piece==='wk') moved.wK=true; if(piece==='bk') moved.bK=true;
    if(piece==='wr' && from===57) moved.wR1=true; if(piece==='wr' && from===64) moved.wR2=true;
    if(piece==='br' && from===1) moved.bR1=true; if(piece==='br' && from===8) moved.bR2=true;
    if(piece[1]==='p' && Math.abs(idxToRC(from).r - idxToRC(to).r)===2){
      enPassant = rcToIdx((idxToRC(from).r + idxToRC(to).r)/2, idxToRC(from).c);
    } else enPassant = null;
    lastMove = { from, to, piece };
    whiteToMove = !whiteToMove;

const nextMoves = allLegalMovesForSide(whiteToMove);
const kingPos = findKing(whiteToMove);
const inCheck = isSquareAttackedOnBoard(kingPos, !whiteToMove);

if (nextMoves.length === 0 && inCheck) {
    showWinner(whiteToMove ? 'Black' : 'White');
} else if (nextMoves.length === 0) {
    showWinner('Draw');
}

render();

    render();
  }

  function showWinner(winner) {
    const overlay = document.createElement('div');
    overlay.className = "overlay"
    overlay.textContent = `${winner} wins!`;

    const btn = document.createElement('button');
    btn.textContent = 'Restart';
    btn.className = 'restart'
    btn.addEventListener('click', () => {
        overlay.remove();
        initBoardArray();
        render();
    });

    const container = document.createElement('div');
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.alignItems = 'center';
    container.appendChild(document.createTextNode(`${winner} wins!`));
    container.appendChild(btn);
    overlay.innerHTML = '';
    overlay.appendChild(container);

    document.body.appendChild(overlay);
}


  let dragging = null;
  let floatEl = null;
  let rafId = null;

  function clearVisualHighlights() {
    document.querySelectorAll('.highlight, .capture').forEach(s => s.classList.remove('highlight','capture'));
  }

  function pointerDownHandler(e) {
    if (e.button !== 0) return;
    const sq = e.target.closest('[data-idx]');
    if (!sq) return;
    const idx = +sq.dataset.idx;
    const p = board[idx];
    if (!p || isWhitePiece(p) !== whiteToMove) return;

    const legal = legalMoves(idx);
    if (!legal.length) return;

    if (dragging) {
        if (floatEl) document.body.removeChild(floatEl);
        dragging = null;
        floatEl = null;
        document.body.style.cursor = '';
    }

    dragging = { from: idx, legal };
    floatEl = document.createElement('img');
    floatEl.src = `./${p}.png`;
    floatEl.style.position = 'fixed';
    floatEl.style.pointerEvents = 'none';
    floatEl.style.width = '76.8px';
    floatEl.style.height = '76.8px';
    document.body.appendChild(floatEl);

    document.body.style.cursor = 'grabbing';

    function move(e) {
        if (!dragging || !floatEl) return;
        floatEl.style.left = e.clientX - 30 + 'px';
        floatEl.style.top = e.clientY - 30 + 'px';
    }

    function up(e) {
        try {
            if (dragging && floatEl) {
                const targetSq = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-idx]');
                if (targetSq) {
                    const to = +targetSq.dataset.idx;
                    if (dragging.legal.includes(to)) applyMove(dragging.from, to);
                }
            }
        } finally {
            if (floatEl) document.body.removeChild(floatEl);
            floatEl = null;
            dragging = null;
            clearVisualHighlights();
            document.removeEventListener('pointermove', move);
            document.removeEventListener('pointerup', up);
            document.body.style.cursor = '';
        }
    }

    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
}




  chessBoard.addEventListener('pointerdown', pointerDownHandler);

  initBoardArray();
  render();
})();