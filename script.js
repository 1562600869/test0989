(function() {
    'use strict';

    const STOP_WORDS = new Set([
        'the', 'a', 'an', 'and', 'or', 'but', 'if', 'then', 'else', 'when',
        'at', 'by', 'for', 'with', 'about', 'against', 'between', 'into', 'through',
        'during', 'before', 'after', 'above', 'below', 'to', 'from', 'up', 'down',
        'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further', 'once',
        'here', 'there', 'all', 'each', 'few', 'more', 'most', 'other', 'some',
        'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too',
        'very', 'can', 'will', 'just', 'don', 'should', 'now', 'i', 'me', 'my',
        'myself', 'we', 'our', 'ours', 'ourselves', 'you', 'your', 'yours',
        'yourself', 'yourselves', 'he', 'him', 'his', 'himself', 'she', 'her',
        'hers', 'herself', 'it', 'its', 'itself', 'they', 'them', 'their',
        'theirs', 'themselves', 'what', 'which', 'who', 'whom', 'this', 'that',
        'these', 'those', 'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
        'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing', 'as', 'until'
    ]);

    const STORAGE_KEY = 'word_analyzer_data';

    const textInput = document.getElementById('textInput');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const resetBtn = document.getElementById('resetBtn');
    const canvas = document.getElementById('wordcloudCanvas');
    const ctx = canvas.getContext('2d');
    const topWordsBody = document.getElementById('topWordsBody');
    const statsEl = document.getElementById('stats');

    let currentWordCounts = new Map();

    function tokenize(text) {
        const rawTokens = text.match(/[^\s]+/g) || [];
        return rawTokens
            .map(token => token.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, ''))
            .filter(token => token.length >= 2);
    }

    function countWords(tokens) {
        const counts = new Map();
        for (const token of tokens) {
            if (!STOP_WORDS.has(token)) {
                counts.set(token, (counts.get(token) || 0) + 1);
            }
        }
        return counts;
    }

    function getRandomColor() {
        const hue = Math.floor(Math.random() * 360);
        const saturation = 60 + Math.floor(Math.random() * 30);
        const lightness = 40 + Math.floor(Math.random() * 20);
        return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
    }

    function measureWord(word, fontSize) {
        ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;
        const metrics = ctx.measureText(word);
        return {
            width: metrics.width,
            height: fontSize
        };
    }

    function checkCollision(rect, placedWords) {
        for (const placed of placedWords) {
            if (
                rect.x < placed.x + placed.width &&
                rect.x + rect.width > placed.x &&
                rect.y < placed.y + placed.height &&
                rect.y + rect.height > placed.y
            ) {
                return true;
            }
        }
        return false;
    }

    function getSpiralPosition(centerX, centerY, angle, spiralCoeff) {
        const radius = spiralCoeff * angle;
        const x = centerX + radius * Math.cos(angle);
        const y = centerY + radius * Math.sin(angle);
        return { x, y };
    }

    function findPosition(word, fontSize, centerX, centerY, placedWords) {
        const { width, height } = measureWord(word, fontSize);
        const spiralCoeff = 0.8;
        const angleStep = 0.2;
        let angle = 0;
        const maxAngle = Math.PI * 40;

        while (angle < maxAngle) {
            const { x, y } = getSpiralPosition(centerX, centerY, angle, spiralCoeff);
            const rect = {
                x: x - width / 2,
                y: y - height / 2,
                width,
                height
            };

            if (
                rect.x >= 5 &&
                rect.y >= 5 &&
                rect.x + rect.width <= canvas.width - 5 &&
                rect.y + rect.height <= canvas.height - 5 &&
                !checkCollision(rect, placedWords)
            ) {
                return rect;
            }

            angle += angleStep;
        }

        return null;
    }

    function drawWordCloud(wordCounts) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const sortedWords = Array.from(wordCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 100);

        if (sortedWords.length === 0) {
            drawEmptyState();
            return;
        }

        const maxFreq = sortedWords[0][1];
        const minFreq = sortedWords[sortedWords.length - 1][1];
        const maxFontSize = 80;
        const minFontSize = 14;

        const placedWords = [];
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;

        for (const [word, freq] of sortedWords) {
            const normalized = maxFreq === minFreq 
                ? 0.5 
                : (freq - minFreq) / (maxFreq - minFreq);
            const fontSize = Math.round(minFontSize + normalized * (maxFontSize - minFontSize));
            const color = getRandomColor();

            const position = findPosition(word, fontSize, centerX, centerY, placedWords);
            
            if (position) {
                ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;
                ctx.fillStyle = color;
                ctx.textBaseline = 'top';
                ctx.fillText(word, position.x, position.y);
                
                placedWords.push({
                    ...position,
                    word,
                    freq,
                    fontSize,
                    color
                });
            }
        }
    }

    function drawEmptyState() {
        ctx.fillStyle = '#9ca3af';
        ctx.font = '18px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('☁️ 粘贴文章后点击「分析」生成词云', canvas.width / 2, canvas.height / 2);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
    }

    function renderTopWords(wordCounts) {
        const sortedWords = Array.from(wordCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 20);

        topWordsBody.innerHTML = '';

        if (sortedWords.length === 0) {
            const tr = document.createElement('tr');
            tr.innerHTML = '<td colspan="3" class="empty-state">暂无数据，请先分析文章</td>';
            topWordsBody.appendChild(tr);
            return;
        }

        const maxFreq = sortedWords[0][1];

        sortedWords.forEach(([word, freq], index) => {
            const tr = document.createElement('tr');
            const rank = index + 1;
            const barWidth = Math.round((freq / maxFreq) * 100);
            
            tr.innerHTML = `
                <td><span class="rank-badge rank-${rank}">${rank}</span></td>
                <td class="word-cell">${word}</td>
                <td>${freq}<span class="frequency-bar" style="width: ${barWidth}px"></span></td>
            `;
            topWordsBody.appendChild(tr);
        });
    }

    function updateStats(totalTokens, totalWords, uniqueWords) {
        if (totalTokens === 0) {
            statsEl.style.display = 'none';
            return;
        }
        statsEl.style.display = 'block';
        statsEl.innerHTML = `
            📊 统计：共识别 ${totalTokens} 个词元，过滤停用词后 ${totalWords} 个有效词，${uniqueWords} 个不同单词
        `;
    }

    function saveToStorage(text, wordCounts) {
        const data = {
            text,
            wordCounts: Array.from(wordCounts.entries()),
            timestamp: Date.now()
        };
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (e) {
            console.warn('无法保存到 localStorage:', e);
        }
    }

    function loadFromStorage() {
        try {
            const dataStr = localStorage.getItem(STORAGE_KEY);
            if (dataStr) {
                const data = JSON.parse(dataStr);
                return {
                    text: data.text || '',
                    wordCounts: new Map(data.wordCounts || [])
                };
            }
        } catch (e) {
            console.warn('无法从 localStorage 读取:', e);
        }
        return { text: '', wordCounts: new Map() };
    }

    function analyze() {
        const text = textInput.value.trim();
        if (!text) {
            alert('请先输入或粘贴英文文章！');
            return;
        }

        const tokens = tokenize(text);
        currentWordCounts = countWords(tokens);
        
        drawWordCloud(currentWordCounts);
        renderTopWords(currentWordCounts);
        updateStats(tokens.length, 
            tokens.filter(t => !STOP_WORDS.has(t)).length, 
            currentWordCounts.size
        );
        saveToStorage(text, currentWordCounts);
    }

    function reset() {
        if (confirm('确定要清空所有数据吗？')) {
            textInput.value = '';
            currentWordCounts.clear();
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            drawEmptyState();
            renderTopWords(new Map());
            statsEl.style.display = 'none';
            localStorage.removeItem(STORAGE_KEY);
        }
    }

    function init() {
        const saved = loadFromStorage();
        
        if (saved.text) {
            textInput.value = saved.text;
        }
        
        currentWordCounts = saved.wordCounts;
        
        if (currentWordCounts.size > 0) {
            drawWordCloud(currentWordCounts);
            renderTopWords(currentWordCounts);
            
            const tokens = tokenize(saved.text);
            updateStats(
                tokens.length,
                tokens.filter(t => !STOP_WORDS.has(t)).length,
                currentWordCounts.size
            );
        } else {
            drawEmptyState();
            renderTopWords(new Map());
        }

        analyzeBtn.addEventListener('click', analyze);
        resetBtn.addEventListener('click', reset);
        
        textInput.addEventListener('keydown', function(e) {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                analyze();
            }
        });
    }

    document.addEventListener('DOMContentLoaded', init);
})();
