document.addEventListener('DOMContentLoaded', () => {
    // --- Element Selectors ---
    const generateBtn = document.getElementById('generate-btn');
    const topicInput = document.getElementById('topic-input');
    const loadingSpinner = document.getElementById('loading-spinner');
    const roadmapOutput = document.getElementById('roadmap-output');
    const actionButtons = document.getElementById('action-buttons');
    const printBtn = document.getElementById('print-btn');
    const clearBtn = document.getElementById('clear-btn');
    const themeToggle = document.getElementById('checkbox');
    const quoteContainer = document.getElementById('quote-container');
    const quoteText = document.getElementById('quote-text');
    // New Dashboard Elements
    const dashboardContainer = document.getElementById('dashboard-container');
    const streakCountEl = document.getElementById('streak-count');
    const getTaskBtn = document.getElementById('get-task-btn');
    const dailyTaskContent = document.getElementById('daily-task-content');

    const API_KEY = 'AIzaSyCOIkmN_WKea7106QRS1yCDwFFTfhJBZCw';
    const converter = new showdown.Converter({ tables: true, strikethrough: true, simpleLineBreaks: true, openLinksInNewWindow: true });
    const quotes = ["The secret of getting ahead is getting started. – Mark Twain", "The best way to predict the future is to create it. – Peter Drucker", "Success is not final, failure is not fatal: it is the courage to continue that counts. – Winston Churchill", "Believe you can and you're halfway there. – Theodore Roosevelt"];

    // --- Event Listeners ---
    generateBtn.addEventListener('click', generatePlan);
    printBtn.addEventListener('click', () => window.print());
    themeToggle.addEventListener('change', toggleTheme);
    clearBtn.addEventListener('click', clearSavedPlan);
    getTaskBtn.addEventListener('click', getDailyTask);

    // --- Initial Load ---
    applyTheme();
    loadSavedPlan();
    updateStreakDisplay();

    // --- Functions ---
    
    function applyTheme() {
        if (localStorage.getItem('theme') === 'dark') {
            document.body.classList.replace('light-mode', 'dark-mode');
            themeToggle.checked = true;
        } else {
            document.body.classList.replace('dark-mode', 'light-mode');
            themeToggle.checked = false;
        }
    }

    function toggleTheme() {
        localStorage.setItem('theme', themeToggle.checked ? 'dark' : 'light');
        applyTheme();
    }
    
    function loadSavedPlan() {
        const savedPlan = localStorage.getItem('aiLearningPlan');
        if (savedPlan) {
            const { topic, level, markdownText } = JSON.parse(savedPlan);
            displayRoadmap(markdownText, topic, level);
            actionButtons.classList.remove('hidden');
            dashboardContainer.classList.remove('hidden');
        }
    }

    function clearSavedPlan() {
        localStorage.removeItem('aiLearningPlan');
        localStorage.removeItem('planCompletion');
        localStorage.removeItem('learningStreak'); // Clear streak too
        roadmapOutput.innerHTML = '';
        actionButtons.classList.add('hidden');
        quoteContainer.classList.add('hidden');
        dashboardContainer.classList.add('hidden');
        topicInput.value = '';
        updateStreakDisplay();
    }

    // --- Learning Streak Logic ---
    function updateStreakDisplay() {
        const streak = JSON.parse(localStorage.getItem('learningStreak')) || { count: 0, lastDate: null };
        streakCountEl.textContent = streak.count;
    }

    function handleTaskCompletion() {
        const today = new Date().toISOString().split('T')[0];
        let streak = JSON.parse(localStorage.getItem('learningStreak')) || { count: 0, lastDate: null };

        if (streak.lastDate === today) {
            return; // Already updated streak today
        }

        const yesterday = new Date(new Date().setDate(new Date().getDate() - 1)).toISOString().split('T')[0];

        if (streak.lastDate === yesterday) {
            streak.count++; // Increment streak
        } else {
            streak.count = 1; // Reset streak
        }
        
        streak.lastDate = today;
        localStorage.setItem('learningStreak', JSON.stringify(streak));
        updateStreakDisplay();
    }
    
    // --- Daily Focus Task Logic ---
    async function getDailyTask() {
        getTaskBtn.disabled = true;
        dailyTaskContent.innerHTML = `<p>Asking the AI for a task...</p>`;
        
        const savedPlan = JSON.parse(localStorage.getItem('aiLearningPlan'));
        if (!savedPlan) {
            dailyTaskContent.innerHTML = `<p>Generate a plan first!</p>`;
            return;
        }

        const completionStatus = JSON.parse(localStorage.getItem('planCompletion')) || {};
        const firstUnfinishedWeek = Array.from(document.querySelectorAll('.timeline-item')).findIndex(item => !item.classList.contains('completed'));
        
        let context = "the user's first week";
        if (firstUnfinishedWeek !== -1) {
            const weekTitle = document.querySelector(`#item-week-${firstUnfinishedWeek} h3`).textContent;
            context = `the user's current week: "${weekTitle}"`;
        }
        
        const prompt = `Based on the learning topic "${savedPlan.topic}" and focusing on ${context}, generate one small, specific, and actionable task that can be completed today. Be encouraging and format it as a single paragraph. 🎯`;
        
        try {
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${API_KEY}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
                }
            );
            if (!response.ok) throw new Error('AI failed to respond.');

            const data = await response.json();
            const taskText = data.candidates[0].content.parts[0].text;
            dailyTaskContent.innerHTML = `<p>${taskText}</p>`;

        } catch(error) {
            dailyTaskContent.innerHTML = `<p>Sorry, couldn't get a task. Please try again.</p>`;
        } finally {
            getTaskBtn.disabled = false;
        }
    }

    // --- Main Planner Logic ---
    async function generatePlan() {
        if (API_KEY === 'YOUR_API_KEY_HERE') {
            alert('Please paste your API key into the script.js file.');
            return;
        }
        const topic = topicInput.value.trim();
        if (!topic) {
            alert("Please enter a skill you want to learn!");
            return;
        }

        loadingSpinner.classList.remove('hidden');
        roadmapOutput.innerHTML = '';
        actionButtons.classList.add('hidden');
        quoteContainer.classList.add('hidden');
        dashboardContainer.classList.add('hidden');
        generateBtn.disabled = true;

        const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
        quoteText.textContent = randomQuote;
        
        const level = document.querySelector('input[name="level"]:checked').value;
        const prompt = `Act as an expert learning coach. Create a detailed, encouraging, and structured 7-week learning plan for a "${level}" aiming to master "${topic}".
        Format the entire response strictly in Markdown. For each week:
        - Use "### Week X: [Title]" for the heading.
        - Provide a concise one-sentence description of the goal.
        - Use a bulleted list (*) for key topics and exercises.
        - **Crucially, include specific, clickable HTTPS links for resources, recommend one real book (with author), and add a "⭐ Note:" with a helpful tip.**
        - Sprinkle relevant emojis. 🚀💡📚`;
        
        try {
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${API_KEY}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
                }
            );

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(`API Error: ${response.status} ${response.statusText} - ${errorData.error.message}`);
            }

            const data = await response.json();
            
            if (!data.candidates?.[0]?.content?.parts) {
                throw new Error("Invalid response format from API.");
            }
            
            const markdownText = data.candidates[0].content.parts[0].text;
            
            localStorage.setItem('aiLearningPlan', JSON.stringify({ topic, level, markdownText }));
            localStorage.removeItem('planCompletion');
            
            displayRoadmap(markdownText, topic, level);
            quoteContainer.classList.remove('hidden');
            actionButtons.classList.remove('hidden');
            dashboardContainer.classList.remove('hidden');

        } catch (error) {
            console.error('Error:', error);
            roadmapOutput.innerHTML = `<p style="color: red; text-align: center;">❌ Failed to generate plan. ${error.message}</p>`;
        } finally {
            loadingSpinner.classList.add('hidden');
            generateBtn.disabled = false;
        }
    }

    function displayRoadmap(markdownText, topic, level) {
        const rawHtml = converter.makeHtml(markdownText);
        let timelineHtml = '<div class="timeline">';
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = rawHtml;
        const moduleTitles = tempDiv.querySelectorAll('h3');
        
        let completionStatus = JSON.parse(localStorage.getItem('planCompletion')) || {};

        moduleTitles.forEach((title, index) => {
            let contentHtml = '';
            let nextElement = title.nextElementSibling;
            while (nextElement && nextElement.tagName !== 'H3') {
                contentHtml += nextElement.outerHTML;
                nextElement = nextElement.nextElementSibling;
            }
            
            const weekId = `week-${index}`;
            const isCompleted = completionStatus[weekId] || false;

            timelineHtml += `
                <div class="timeline-item ${isCompleted ? 'completed' : ''}" id="item-${weekId}" style="animation-delay: ${index * 0.15}s;">
                    <div class="timeline-content">
                        <div class="completion-check">
                            <input type="checkbox" id="${weekId}" ${isCompleted ? 'checked' : ''}>
                            <label for="${weekId}">Mark as Completed</label>
                        </div>
                        <h3>${title.innerText}</h3>
                        ${contentHtml}
                    </div>
                </div>
            `;
        });
        
        timelineHtml += '</div>';
        const finalHtml = `<h2>Your 7-Week Roadmap for ${topic}</h2>` + timelineHtml;
        roadmapOutput.innerHTML = finalHtml;
        
        moduleTitles.forEach((_, index) => {
            const weekId = `week-${index}`;
            const checkbox = document.getElementById(weekId);
            checkbox.addEventListener('change', (event) => {
                const timelineItem = document.getElementById(`item-${weekId}`);
                completionStatus[weekId] = event.target.checked;
                
                if (event.target.checked) {
                    timelineItem.classList.add('completed');
                    handleTaskCompletion(); // Update streak on completion
                } else {
                    timelineItem.classList.remove('completed');
                }
                localStorage.setItem('planCompletion', JSON.stringify(completionStatus));
            });
        });
    }
});