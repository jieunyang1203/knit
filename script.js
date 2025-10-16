let font;
let typedChars = [];
let currentX = 100;
let currentY;
let params = {
  stitchType: 'running',
  stitchSize: 12,
  density: 0.25,
  color: 'black'
};

function preload() {
  font = loadFont('CrimsonPro-Bold.ttf');
}

function setup() {
  let canvas = createCanvas(windowWidth, windowHeight - 110);
  canvas.parent('canvas-container');
  currentY = 150; // 헤더와 버튼 아래에서 시작

  // 캔버스에 포커스 설정
  canvas.elt.setAttribute('tabindex', '0');
  canvas.elt.focus();

  setupControls();
  textFont(font);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight - 110);
}

function draw() {
  background('#C1C3C0');

  // 마우스 Y 위치에 따라 density와 stitchSize 조절 (바느질 느낌 유지하도록 범위 제한)
  params.density = map(mouseY, 0, height, 0.2, 0.35);
  params.stitchSize = map(mouseY, 0, height, 8, 16);

  // 모든 타이핑된 글자 그리기
  for (let i = 0; i < typedChars.length; i++) {
    let charObj = typedChars[i];
    drawStitch(charObj);

    // 애니메이션 진행 (적당한 속도)
    if (charObj.progress < 1) {
      charObj.progress += 0.015;
      if (charObj.progress > 1) charObj.progress = 1;
    }
  }
}

// 글자 사이 연결선 (현재 스티치 타입과 density에 따라)
function drawConnectionLine(char1, char2) {
  let col = color(0, 0, 0, 100);
  let startX = char1.x + 60;
  let startY = char1.y;
  let endX = char2.x - 30;
  let endY = char2.y;
  let distance = dist(startX, startY, endX, endY);

  // density에 따라 세그먼트 수 조절
  let segments = max(3, floor(distance * params.density * 0.05));

  switch(params.stitchType) {
    case 'running':
      // Running Stitch: 점선
      stroke(col);
      strokeWeight(1.5);
      for (let i = 0; i < segments; i += 2) {
        let t1 = i / segments;
        let t2 = (i + 1) / segments;
        let x1 = lerp(startX, endX, t1);
        let y1 = lerp(startY, endY, t1);
        let x2 = lerp(startX, endX, t2);
        let y2 = lerp(startY, endY, t2);
        line(x1, y1, x2, y2);
      }
      break;

    case 'cross':
      // Cross Stitch: X자 패턴
      stroke(col);
      strokeWeight(1);
      let crossCount = max(2, floor(segments * 0.6));
      for (let i = 0; i < crossCount; i++) {
        let t = (i + 0.5) / crossCount;
        let x = lerp(startX, endX, t);
        let y = lerp(startY, endY, t);
        let size = 4;
        line(x - size, y - size, x + size, y + size);
        line(x + size, y - size, x - size, y + size);
      }
      break;

    case 'chain':
      // Chain Stitch: 작은 고리들
      noFill();
      stroke(col);
      strokeWeight(1.5);
      let chainCount = max(2, floor(segments * 0.7));
      for (let i = 0; i < chainCount; i++) {
        let t = (i + 0.5) / chainCount;
        let x = lerp(startX, endX, t);
        let y = lerp(startY, endY, t);
        ellipse(x, y, 6, 6);
      }
      break;

    case 'french':
      // French Knot: 감긴 실 느낌
      stroke(col);
      strokeWeight(1.5);
      noFill();
      let waveSegs = max(6, segments);
      for (let i = 0; i < waveSegs - 1; i++) {
        let t1 = i / waveSegs;
        let t2 = (i + 1) / waveSegs;
        let x1 = lerp(startX, endX, t1);
        let y1 = lerp(startY, endY, t1) + sin(t1 * PI * 4) * 3;
        let x2 = lerp(startX, endX, t2);
        let y2 = lerp(startY, endY, t2) + sin(t2 * PI * 4) * 3;
        line(x1, y1, x2, y2);
      }
      break;
  }
}

function keyTyped() {
  // 한글 입력 차단
  if (key.length === 1 && key !== ' ') {
    // 한글 범위 체크 (AC00-D7AF)
    let code = key.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7AF) {
      return false; // 한글이면 무시
    }

    // 영문, 숫자, 기호만 허용
    addCharacter(key);
    updateTextInput();
    return false;
  }
}

function keyPressed() {
  // 스페이스바 - 공백 문자 추가
  if (keyCode === 32) {
    addCharacter(' ');
    updateTextInput();
    return false;
  }

  // 백스페이스 - 맨 마지막 글자만 삭제
  if (keyCode === BACKSPACE) {
    if (typedChars.length > 0) {
      let removed = typedChars.pop();

      // 삭제된 글자만큼 currentX 위치 되돌리기
      if (removed.char === ' ') {
        currentX -= 40;
      } else {
        let bounds = font.textBounds(removed.char, 0, 0, 120);
        currentX -= bounds.w + 30;
      }

      // 만약 currentX가 100보다 작아지면 이전 줄로 올라가야 함
      // (간단하게 100으로 제한)
      if (currentX < 100) {
        currentX = 100;
      }

      updateTextInput();
    }
    return false;
  }

  // 엔터
  if (keyCode === ENTER) {
    currentX = 100;
    currentY += 120;
    return false;
  }
}

// 입력창에 타이핑된 텍스트 업데이트
function updateTextInput() {
  let text = '';
  for (let charObj of typedChars) {
    text += charObj.char;
  }
  document.getElementById('textInput').value = text;
}

function addCharacter(char) {
  // 화면 벗어나면 다음 줄로
  if (currentX > width - 150) {
    currentX = 100;
    currentY += 120;
  }

  // 글자 정보 저장 (points는 저장하지 않고 매번 생성)
  let charObj = {
    char: char,
    x: currentX,
    y: currentY,
    progress: 0
  };

  typedChars.push(charObj);

  // 다음 글자 위치
  if (char === ' ') {
    currentX += 40;
  } else {
    let bounds = font.textBounds(char, 0, 0, 120);
    currentX += bounds.w + 30;
  }
}

function drawStitch(charObj) {
  // 스페이스는 그리지 않음
  if (charObj.char === ' ') return;

  push();
  translate(charObj.x, charObj.y);

  // 프렌치 노트는 density를 더 낮게 설정 (매듭이 크기 때문)
  let density = params.stitchType === 'french' ? params.density * 0.6 : params.density;

  // 현재 density로 매번 points 생성 (실시간 변경을 위해)
  let points = font.textToPoints(charObj.char, 0, 0, 120, {
    sampleFactor: density,
    simplifyThreshold: 0
  });

  let visiblePoints = floor(points.length * charObj.progress);

  // 현재 params의 색상과 스티치 타입 사용 (모든 글자가 동일한 모드로 표시)
  let col = getThreadColor(params.color);

  // 섀도우 레이어 (배경색의 더 진한 버전)
  push();
  translate(1, 1); // 오프셋
  let shadowCol = color(150, 152, 148, 180); // #C1C3C0의 더 어두운 버전

  switch(params.stitchType) {
    case 'running':
      drawRunningStitch(points, visiblePoints, shadowCol);
      break;
    case 'cross':
      drawCrossStitch(points, visiblePoints, shadowCol);
      break;
    case 'chain':
      drawChainStitch(points, visiblePoints, shadowCol);
      break;
    case 'french':
      drawFrenchKnot(points, visiblePoints, shadowCol);
      break;
  }
  pop();

  // 원래 색상 레이어
  switch(params.stitchType) {
    case 'running':
      drawRunningStitch(points, visiblePoints, col);
      break;
    case 'cross':
      drawCrossStitch(points, visiblePoints, col);
      break;
    case 'chain':
      drawChainStitch(points, visiblePoints, col);
      break;
    case 'french':
      drawFrenchKnot(points, visiblePoints, col);
      break;
  }

  pop();
}

// Running Stitch - 점선
function drawRunningStitch(points, visible, col) {
  stroke(col);
  strokeWeight(map(params.stitchSize, 8, 16, 1.5, 3));
  noFill();

  for (let i = 0; i < visible; i += 2) {
    if (i + 1 < visible) {
      line(points[i].x, points[i].y, points[i + 1].x, points[i + 1].y);
    }
  }
}

// Cross Stitch - X자 교차
function drawCrossStitch(points, visible, col) {
  stroke(col);
  strokeWeight(map(params.stitchSize, 8, 16, 1, 2.5));

  let size = params.stitchSize;
  for (let i = 0; i < visible; i++) {
    let p = points[i];
    // X자 그리기
    line(p.x - size/2, p.y - size/2, p.x + size/2, p.y + size/2);
    line(p.x + size/2, p.y - size/2, p.x - size/2, p.y + size/2);
  }
}

// Chain Stitch - 고리 연결
function drawChainStitch(points, visible, col) {
  noFill();
  stroke(col);
  strokeWeight(map(params.stitchSize, 8, 16, 1.5, 3));

  let size = params.stitchSize;
  for (let i = 0; i < visible; i++) {
    let p = points[i];
    ellipse(p.x, p.y, size, size);

    // 다음 포인트와 연결
    if (i < visible - 1) {
      let next = points[i + 1];
      line(p.x, p.y + size/2, next.x, next.y - size/2);
    }
  }
}

// French Knot - 매듭 (바느질 느낌 강화)
function drawFrenchKnot(points, visible, col) {
  let size = params.stitchSize;

  for (let i = 0; i < visible; i++) {
    let p = points[i];

    // 중심 매듭
    fill(col);
    noStroke();
    ellipse(p.x, p.y, size * 0.6, size * 0.6);

    // 실이 감긴 효과 - 작은 원들
    noFill();
    stroke(col);
    strokeWeight(map(params.stitchSize, 8, 16, 1, 2));

    // 나선 효과
    let loops = 3;
    for (let j = 0; j < loops; j++) {
      let angle = (j / loops) * TWO_PI;
      let radius = size * 0.4;
      let x1 = p.x + cos(angle) * radius;
      let y1 = p.y + sin(angle) * radius;
      let x2 = p.x + cos(angle + PI) * radius * 0.3;
      let y2 = p.y + sin(angle + PI) * radius * 0.3;
      line(x1, y1, x2, y2);
    }

    // 테두리 강조
    noFill();
    stroke(col);
    strokeWeight(map(params.stitchSize, 8, 16, 1.5, 3));
    ellipse(p.x, p.y, size * 0.8, size * 0.8);
  }
}

function getThreadColor(colorName) {
  switch(colorName) {
    case 'black':
      return color(0, 0, 0);
    case 'red':
      return color(220, 60, 60);
    case 'blue':
      return color(50, 100, 200);
    case 'gold':
      return color(200, 150, 0);
    case 'rainbow':
      colorMode(HSB);
      let c = color((frameCount * 2) % 360, 70, 70);
      colorMode(RGB);
      return c;
    default:
      return color(0);
  }
}

function setupControls() {
  // 스티치 버튼 클릭 이벤트
  let stitchBtns = document.querySelectorAll('.stitch-btn');
  stitchBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // 모든 버튼에서 active 클래스 제거
      stitchBtns.forEach(b => b.classList.remove('active'));
      // 클릭한 버튼에 active 추가
      btn.classList.add('active');
      // 스티치 타입 변경
      params.stitchType = btn.getAttribute('data-stitch');
      // 버튼 클릭 후 캔버스로 포커스 이동
      document.querySelector('canvas').focus();
    });
  });

  // 입력창 직접 입력 방지 (커서는 표시되지만 타이핑은 캔버스에서만)
  let textInput = document.getElementById('textInput');
  textInput.addEventListener('keydown', (e) => {
    e.preventDefault();
    // 캔버스로 포커스 이동
    document.querySelector('canvas').focus();
  });

  // 입력창 클릭 시 캔버스로 포커스
  textInput.addEventListener('click', () => {
    document.querySelector('canvas').focus();
  });
}