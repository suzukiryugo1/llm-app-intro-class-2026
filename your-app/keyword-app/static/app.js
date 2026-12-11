// 画面の部品を、HTMLのidで取り出しておく。
const form = document.getElementById('question-form');
const questionInput = document.getElementById('question');
const button = document.getElementById('send-button');
const statusText = document.getElementById('status');
const answerArea = document.getElementById('answer');
const keywordsArea = document.getElementById('keywords');
const sourcesList = document.getElementById('sources');

// LLMに渡した資料を一覧で表示する。
function showSources(sources) {
  sourcesList.replaceChildren(); // 前回の表示を消す
  for (const source of sources) {
    const item = document.createElement('li');

    const title = document.createElement('strong');
    title.textContent = '[資料' + source.id + '] ' + source.title + ' / ' + source.heading;

    const body = document.createElement('p');
    body.textContent = source.body;

    const note = document.createElement('small');
    note.textContent = '原本: data/' + source.source + ' の' + source.slide + '枚目 / 一致した検索語の数: ' + source.score;

    item.appendChild(title);
    item.appendChild(body);
    item.appendChild(note);
    sourcesList.appendChild(item);
  }
}

// 「質問する」ボタンを押したときの処理。
async function askQuestion(event) {
  event.preventDefault(); // フォーム送信でページが再読み込みされるのを止める

  const question = questionInput.value.trim();
  if (question === '') {
    statusText.textContent = '質問を入力してください。';
    return;
  }

  // 前回の結果を消し、ボタンを押せないようにする。
  button.disabled = true;
  statusText.textContent = '調べています…';
  answerArea.textContent = '';
  keywordsArea.textContent = '-';
  showSources([]);

  try {
    // サーバーに質問を送る。
    const response = await fetch('/api/ask', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({question: question})
    });
    const data = await response.json();

    if (!response.ok) {
      // サーバーが返したエラーの説明を表示する。
      let message = '入力内容を確認してください。';
      if (typeof data.detail === 'string') {
        message = data.detail;
      }
      throw new Error(message);
    }

    // textContentを使い、LLMの出力をHTMLとして実行しない。
    answerArea.textContent = data.answer;
    keywordsArea.textContent = data.keywords.join('、');
    showSources(data.sources);
    statusText.textContent = '完了（入力' + data.input_tokens + 'トークン・出力' + data.output_tokens + 'トークン）';
  } catch (error) {
    statusText.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

const loadSourcesButton = document.getElementById('load-sources-button');
const sourcesStatus = document.getElementById('sources-status');
const allSourcesList = document.getElementById('all-sources');

async function loadSources() {
  loadSourcesButton.disabled = true;
  sourcesStatus.textContent = '資料一覧を読み込んでいます…';
  allSourcesList.replaceChildren();

  try {
    const response = await fetch('/api/sources');
    const data = await response.json();

    if (!response.ok) {
      throw new Error('資料一覧を取得できませんでした。');
    }

    for (const source of data.sources) {
      const item = document.createElement('li');
      item.textContent = source.name + '：' + source.slide_count + '枚';
      allSourcesList.appendChild(item);
    }

    if (data.sources.length === 0) {
      sourcesStatus.textContent = '登録された資料はありません。';
    } else {
      sourcesStatus.textContent = '資料一覧を表示しました。';
    }
  } catch (error) {
    sourcesStatus.textContent = error.message;
  } finally {
    loadSourcesButton.disabled = false;
  }
}

loadSourcesButton.addEventListener('click', loadSources);
form.addEventListener('submit', askQuestion);
