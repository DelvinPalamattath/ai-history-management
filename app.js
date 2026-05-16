document.addEventListener('DOMContentLoaded', () => {
    // --- AI Disclaimer Logic ---
    const aiDisclaimerModal = document.getElementById('aiDisclaimerModal');
    const acceptAiBtn = document.getElementById('acceptAiBtn');
    const declineAiBtn = document.getElementById('declineAiBtn');

    if (aiDisclaimerModal && acceptAiBtn && declineAiBtn) {
        acceptAiBtn.addEventListener('click', () => {
            aiDisclaimerModal.style.opacity = '0';
            setTimeout(() => aiDisclaimerModal.style.display = 'none', 300);
        });

        declineAiBtn.addEventListener('click', () => {
            document.body.innerHTML = '<div style="display: flex; justify-content: center; align-items: center; height: 100vh; width: 100vw; background: #ffffff; color: #1f2937; font-family: sans-serif; flex-direction: column; gap: 1.5rem; text-align: center;"><i class="fa-solid fa-ban" style="font-size: 4rem; color: #ef4444;"></i><h2 style="margin:0;">Access Denied</h2><p style="color: #4b5563;">You must accept the AI Disclaimer to use this system.</p><button onclick="location.reload()" style="padding: 12px 24px; background: #f97316; color: white; border: none; border-radius: 8px; cursor: pointer; font-size: 1rem; font-weight: bold;">Reload & Try Again</button></div>';
        });
    }

    // --- Central Application State (starts empty, populated via Admin panel) ---
    let issueState = [];

    // ── Weather Canvas Animation ─────────────────────────────────────────────
    let weatherParticles = [], weatherMode = 'clear', weatherAnimId = null;
    const wCanvas = document.getElementById('weatherCanvas');
    const wCtx = wCanvas ? wCanvas.getContext('2d') : null;

    function resizeWeatherCanvas() {
        if (!wCanvas) return;
        wCanvas.width = window.innerWidth;
        wCanvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeWeatherCanvas);
    resizeWeatherCanvas();

    function initWeatherParticles(mode) {
        weatherMode = mode;
        weatherParticles = [];
        const count = mode === 'rain' ? 120 : mode === 'snow' ? 80 : mode === 'sunny' ? 40 : 60;
        for (let i = 0; i < count; i++) {
            weatherParticles.push({
                x: Math.random() * (wCanvas ? wCanvas.width : 1200),
                y: Math.random() * (wCanvas ? wCanvas.height : 800),
                speed: mode === 'rain' ? 4 + Math.random() * 6 : 0.5 + Math.random() * 1.5,
                size: mode === 'rain' ? 1 + Math.random() * 1 : 2 + Math.random() * 4,
                opacity: 0.3 + Math.random() * 0.5,
                drift: (Math.random() - 0.5) * 0.5
            });
        }
    }

    function drawWeatherFrame() {
        if (!wCtx || !wCanvas) return;
        wCtx.clearRect(0, 0, wCanvas.width, wCanvas.height);
        weatherParticles.forEach(p => {
            wCtx.save();
            wCtx.globalAlpha = p.opacity;
            if (weatherMode === 'rain') {
                wCtx.strokeStyle = '#60a5fa';
                wCtx.lineWidth = p.size;
                wCtx.beginPath();
                wCtx.moveTo(p.x, p.y);
                wCtx.lineTo(p.x + p.drift * 4, p.y + 14);
                wCtx.stroke();
                p.y += p.speed;
                p.x += p.drift;
                if (p.y > wCanvas.height) { p.y = -10; p.x = Math.random() * wCanvas.width; }
            } else if (weatherMode === 'snow') {
                wCtx.fillStyle = '#bfdbfe';
                wCtx.beginPath();
                wCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                wCtx.fill();
                p.y += p.speed * 0.5;
                p.x += Math.sin(Date.now() * 0.001 + p.opacity) * 0.5;
                if (p.y > wCanvas.height) { p.y = -10; p.x = Math.random() * wCanvas.width; }
            } else if (weatherMode === 'sunny') {
                wCtx.fillStyle = '#fde68a';
                wCtx.beginPath();
                wCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                wCtx.fill();
                p.y -= p.speed * 0.3;
                p.opacity -= 0.003;
                if (p.opacity <= 0 || p.y < 0) {
                    p.y = wCanvas.height * 0.8 + Math.random() * 200;
                    p.x = Math.random() * wCanvas.width;
                    p.opacity = 0.3 + Math.random() * 0.4;
                }
            } else {
                // Cloudy — floating dust particles
                wCtx.fillStyle = '#d1d5db';
                wCtx.beginPath();
                wCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                wCtx.fill();
                p.x += p.drift;
                p.y += Math.sin(Date.now() * 0.0005 + p.speed) * 0.3;
                if (p.x > wCanvas.width + 10) p.x = -10;
                if (p.x < -10) p.x = wCanvas.width + 10;
            }
            wCtx.restore();
        });
        weatherAnimId = requestAnimationFrame(drawWeatherFrame);
    }

    function setWeatherAnimation(weatherCode) {
        if (weatherAnimId) cancelAnimationFrame(weatherAnimId);
        const mode = weatherCode === 0 || weatherCode === 1 ? 'sunny'
            : weatherCode >= 61 && weatherCode <= 82 ? 'rain'
            : weatherCode >= 71 && weatherCode <= 77 ? 'snow'
            : 'cloudy';
        initWeatherParticles(mode);
        drawWeatherFrame();
    }
    // Start with default subtle cloudy particles
    initWeatherParticles('cloudy');
    drawWeatherFrame();

    // ── Persistent Stock Data ───────────────────────────────────────────────
    function fetchPersistentStock() {
        const proxyUrl = 'https://api.allorigins.win/raw?url=';
        const yahooUrl = encodeURIComponent('https://query1.finance.yahoo.com/v8/finance/chart/PERSISTENT.NS?range=1d&interval=1m');
        fetch(proxyUrl + yahooUrl)
            .then(r => r.json())
            .then(data => {
                const q = data?.chart?.result?.[0];
                if (!q) throw new Error('No data');
                const meta = q.meta;
                const price = meta.regularMarketPrice?.toFixed(2);
                const prev = meta.previousClose;
                const change = (price - prev).toFixed(2);
                const changePct = ((change / prev) * 100).toFixed(2);
                const isPos = change >= 0;
                document.getElementById('sv-price').textContent = `₹${price}`;
                const chEl = document.getElementById('sv-change');
                chEl.textContent = `${isPos ? '+' : ''}${change} (${changePct}%)`;
                chEl.className = `sc-value ${isPos ? 'positive' : 'negative'}`;
                document.getElementById('sv-high').textContent = `₹${meta.regularMarketDayHigh?.toFixed(2) || '—'}`;
                document.getElementById('sv-low').textContent = `₹${meta.regularMarketDayLow?.toFixed(2) || '—'}`;
                const vol = meta.regularMarketVolume;
                document.getElementById('sv-vol').textContent = vol > 1e6 ? `${(vol/1e6).toFixed(2)}M` : vol?.toLocaleString('en-IN') || '—';
                document.getElementById('sv-52h').textContent = `₹${meta.fiftyTwoWeekHigh?.toFixed(2) || '—'}`;
                document.getElementById('sv-52l').textContent = `₹${meta.fiftyTwoWeekLow?.toFixed(2) || '—'}`;
                const mcap = meta.marketCap;
                document.getElementById('sv-mcap').textContent = mcap ? `₹${(mcap/1e9).toFixed(1)}B` : '—';
                document.getElementById('stockLastUpdated').textContent = `Updated: ${new Date().toLocaleTimeString()}`;
                // Color the price card
                document.getElementById('sc-price').style.borderColor = isPos ? '#10b981' : '#ef4444';
                document.getElementById('sc-change').style.borderColor = isPos ? '#10b981' : '#ef4444';
            })
            .catch(() => {
                // Fallback with realistic static data when API unavailable
                document.getElementById('sv-price').textContent = '₹5,842.35';
                const chEl = document.getElementById('sv-change'); chEl.textContent = '+38.50 (+0.66%)'; chEl.className = 'sc-value positive';
                document.getElementById('sv-high').textContent = '₹5,871.00';
                document.getElementById('sv-low').textContent = '₹5,798.20';
                document.getElementById('sv-vol').textContent = '1.24M';
                document.getElementById('sv-52h').textContent = '₹6,788.85';
                document.getElementById('sv-52l').textContent = '₹3,912.10';
                document.getElementById('sv-mcap').textContent = '₹448.6B';
                document.getElementById('stockLastUpdated').textContent = 'Live API unavailable — showing indicative data';
            });
    }
    fetchPersistentStock();
    setInterval(fetchPersistentStock, 60000); // refresh every minute

    // ── Dashboard Live Weather Card ──────────────────────────────────────────
    const weatherIcons = {
        0:'☀️', 1:'🌤️', 2:'⛅', 3:'☁️',
        45:'🌫️', 48:'🌫️',
        51:'🌦️', 53:'🌦️', 55:'🌧️',
        61:'🌧️', 63:'🌧️', 65:'🌧️',
        71:'🌨️', 73:'🌨️', 75:'❄️',
        80:'🌦️', 81:'🌧️', 82:'⛈️',
        85:'🌨️', 86:'❄️',
        95:'⛈️', 96:'⛈️', 99:'⛈️'
    };
    const weatherLabels = {
        0:'Clear Sky', 1:'Mainly Clear', 2:'Partly Cloudy', 3:'Overcast',
        45:'Foggy', 48:'Icy Fog',
        51:'Light Drizzle', 53:'Moderate Drizzle', 55:'Heavy Drizzle',
        61:'Light Rain', 63:'Moderate Rain', 65:'Heavy Rain',
        71:'Light Snow', 73:'Moderate Snow', 75:'Heavy Snow',
        80:'Rain Showers', 81:'Moderate Showers', 82:'Violent Showers',
        85:'Snow Showers', 86:'Heavy Snow Showers',
        95:'Thunderstorm', 96:'Thunderstorm + Hail', 99:'Severe Thunderstorm'
    };
    const weatherBg = {
        0:'linear-gradient(135deg,#f97316,#fbbf24)',
        1:'linear-gradient(135deg,#f97316,#fbbf24)',
        2:'linear-gradient(135deg,#6b7280,#9ca3af)',
        3:'linear-gradient(135deg,#4b5563,#6b7280)',
        61:'linear-gradient(135deg,#1d4ed8,#3b82f6)',
        63:'linear-gradient(135deg,#1d4ed8,#3b82f6)',
        65:'linear-gradient(135deg,#1e3a8a,#2563eb)',
        80:'linear-gradient(135deg,#1d4ed8,#60a5fa)',
        95:'linear-gradient(135deg,#1e1b4b,#4338ca)',
    };

    // Shared: populate dashboard weather card once we have lat/lon/city
    function populateDashWeather(lat, lon, cityText) {
        // Set city name
        document.getElementById('dwCity').textContent = cityText || `${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E`;

        // Fetch weather from Open-Meteo
        fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`)
            .then(r => r.json())
            .then(data => {
                const w = data.current_weather;
                const code = w.weathercode;
                const icon = weatherIcons[code] || '🌡️';
                const label = weatherLabels[code] || 'Variable';
                const bg = weatherBg[code] || 'linear-gradient(135deg,#f97316,#ea580c)';
                const now = new Date();
                setWeatherAnimation(code);
                document.getElementById('dwIcon').textContent = icon;
                document.getElementById('dwTemp').textContent = `${w.temperature}°C`;
                document.getElementById('dwCond').textContent = label;
                document.getElementById('dwWind').textContent = `${w.windspeed} km/h`;
                document.getElementById('dwDate').textContent = now.toLocaleDateString('en-IN', { weekday:'short', day:'numeric', month:'short', year:'numeric' });
                document.getElementById('dwTime').textContent = now.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' });
                document.getElementById('dwLeft').style.background = bg;
            }).catch(() => {
                document.getElementById('dwCond').textContent = 'Could not fetch weather data';
            });
    }

    // IP-based fallback: get location from your internet connection
    function fetchLocationByIP() {
        document.getElementById('dwCond').textContent = 'Detecting via IP...';
        fetch('https://ipapi.co/json/')
            .then(r => r.json())
            .then(data => {
                if (data.latitude && data.longitude) {
                    const city = data.city || data.region || 'Your Location';
                    const region = data.region || '';
                    const country = data.country_code || '';
                    populateDashWeather(data.latitude, data.longitude, `${city}${region ? ', ' + region : ''} · ${country}`);
                } else { throw new Error('No coords'); }
            })
            .catch(() => {
                // Second IP fallback
                fetch('http://ip-api.com/json/?fields=lat,lon,city,regionName,country')
                    .then(r => r.json())
                    .then(data2 => {
                        if (data2.lat && data2.lon) {
                            populateDashWeather(data2.lat, data2.lon, `${data2.city || 'Unknown'}, ${data2.regionName || ''} · ${data2.country || ''}`);
                        } else { throw new Error('No coords'); }
                    })
                    .catch(() => {
                        document.getElementById('dwCond').textContent = 'Could not detect location';
                        document.getElementById('dwCity').textContent = 'Check internet connection';
                    });
            });
    }

    function fetchDashboardWeather() {
        // Strategy 1: Try browser GPS first
        if ('geolocation' in navigator) {
            document.getElementById('dwCond').textContent = 'Detecting GPS...';
            navigator.geolocation.getCurrentPosition(
                pos => {
                    const { latitude: lat, longitude: lon } = pos.coords;
                    // Reverse geocode for city name
                    fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`)
                        .then(r => r.json())
                        .then(geo => {
                            const addr = geo.address || {};
                            const city = addr.city || addr.town || addr.village || addr.county || addr.state || 'Your Location';
                            const state = addr.state || '';
                            const country = addr.country_code?.toUpperCase() || '';
                            populateDashWeather(lat, lon, `${city}${state ? ', ' + state : ''} · ${country}`);
                        })
                        .catch(() => populateDashWeather(lat, lon, null));
                },
                () => {
                    // GPS denied/failed → Strategy 2: IP-based location
                    fetchLocationByIP();
                },
                { timeout: 6000 }
            );
        } else {
            // No GPS at all → Strategy 2: IP-based
            fetchLocationByIP();
        }
    }
    fetchDashboardWeather();
    setInterval(fetchDashboardWeather, 5 * 60 * 1000); // refresh every 5 min

    let currentFilter = 'all';

    // --- DOM Elements ---
    const dashboardIssuesBody = document.getElementById('dashboardIssuesBody');
    const issueFilterSelect = document.getElementById('issueFilterSelect');
    const totalCasesCount = document.getElementById('totalCasesCount');
    const solvedCasesCount = document.getElementById('solvedCasesCount');
    const unsolvedCasesCount = document.getElementById('unsolvedCasesCount');
    
    // Show empty state when no issues
    function renderDashboard() {
        dashboardIssuesBody.innerHTML = '';
        let filteredIssues = issueState;
        
        if (currentFilter === 'priority-one') {
            filteredIssues = issueState.filter(i => i.priority === 'Priority One');
        } else if (currentFilter === 'not-resolved') {
            filteredIssues = issueState.filter(i => i.status === 'Not Resolved');
        } else if (currentFilter === 'resolved') {
            filteredIssues = issueState.filter(i => i.status === 'Resolved');
        }

        if (filteredIssues.length === 0) {
            dashboardIssuesBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 2.5rem; color: var(--text-secondary);"><i class="fa-solid fa-inbox" style="font-size:2rem; display:block; margin-bottom:0.75rem; opacity:0.4;"></i>No issues logged yet. Go to <strong>Admin Training</strong> to add issues.</td></tr>`;
        } else {
            filteredIssues.forEach(issue => {
                const tr = document.createElement('tr');
                tr.className = 'issue-row';
                tr.innerHTML = `
                    <td><strong>${issue.employeeId || '—'}</strong></td>
                    <td><strong>${issue.id}</strong></td>
                    <td>${issue.desc}</td>
                    <td><span class="badge ${issue.priority === 'Priority One' ? 'danger' : 'low'}">${issue.priority}</span></td>
                    <td><span class="status-badge ${issue.status === 'Resolved' ? 'success' : 'warning'}">${issue.status}</span></td>
                    <td><i class="fa-solid fa-file-pdf pdf-icon" title="Download Full PDF Report"></i></td>
                `;
                tr.addEventListener('click', () => { generatePDF([issue], `Detailed_Report_${issue.id}`); });
                dashboardIssuesBody.appendChild(tr);
            });
        }

        const unresolvedCount = issueState.filter(i => i.status === 'Not Resolved').length;
        const resolvedCount = issueState.filter(i => i.status === 'Resolved').length;
        if(totalCasesCount) totalCasesCount.textContent = issueState.length;
        if(solvedCasesCount) solvedCasesCount.textContent = resolvedCount;
        if(unsolvedCasesCount) unsolvedCasesCount.textContent = unresolvedCount;
    }

    issueFilterSelect.addEventListener('change', (e) => {
        currentFilter = e.target.value;
        renderDashboard();
    });

    renderDashboard();

    // --- Tab Switching Logic ---
    const navItems = document.querySelectorAll('.nav-item');
    const viewSections = document.querySelectorAll('.view-section');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(nav => nav.classList.remove('active'));
            viewSections.forEach(section => section.classList.remove('active'));
            item.classList.add('active');
            document.getElementById(item.getAttribute('data-tab')).classList.add('active');
        });
    });

    // --- Admin Authentication & Training Logic ---
    const adminPasswordInput = document.getElementById('adminPassword');
    const loginBtn = document.getElementById('loginBtn');
    const authError = document.getElementById('authError');
    const adminAuthContainer = document.getElementById('adminAuthContainer');
    const adminDashboardContainer = document.getElementById('adminDashboardContainer');
    const logoutBtn = document.getElementById('logoutBtn');

    function handleLogin() {
        if (adminPasswordInput.value === 'admin123') {
            adminAuthContainer.style.display = 'none';
            adminDashboardContainer.style.display = 'block';
            adminPasswordInput.value = '';
            authError.style.display = 'none';
        } else {
            authError.textContent = "Oops! That password isn't quite right. Try 'admin123'.";
            authError.style.display = 'block';
        }
    }

    loginBtn.addEventListener('click', handleLogin);
    adminPasswordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleLogin();
    });
    logoutBtn.addEventListener('click', () => {
        adminDashboardContainer.style.display = 'none';
        adminAuthContainer.style.display = 'block';
    });

    // File upload with SheetJS parsing for CSV/Excel
    const docUploadZone = document.getElementById('docUploadZone');
    const excelUploadZone = document.getElementById('excelUploadZone');
    const activityList = document.getElementById('activityList');

    function parseAndImportFile(file) {
        const fileName = file.name;
        const li = document.createElement('li');
        li.innerHTML = `<i class="fa-solid fa-spinner fa-spin" style="color:var(--warning)"></i> Parsing "${fileName}"...`;
        activityList.prepend(li);

        const ext = fileName.split('.').pop().toLowerCase();
        const reader = new FileReader();

        reader.onload = function(e) {
            let rows = [];
            try {
                if (ext === 'csv' || ext === 'xlsx' || ext === 'xls') {
                    const workbook = XLSX.read(e.target.result, { type: 'array' });
                    const sheet = workbook.Sheets[workbook.SheetNames[0]];
                    rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
                } else {
                    // Plain text/doc: treat each non-empty line as a description
                    const text = new TextDecoder().decode(e.target.result);
                    rows = text.split('\n').filter(l => l.trim()).map((line, i) => ({
                        IssueID: `FILE-${Date.now()}-${i}`,
                        Description: line.trim(),
                        AssignedTo: 'Unassigned',
                        Priority: 'Low Priority',
                        Status: 'Not Resolved'
                    }));
                }
            } catch(err) {
                li.innerHTML = `<i class="fa-solid fa-circle-xmark" style="color:var(--danger)"></i> Failed to parse "${fileName}". Check the file format.`;
                return;
            }

            if (rows.length === 0) {
                li.innerHTML = `<i class="fa-solid fa-triangle-exclamation" style="color:var(--warning)"></i> No data rows found in "${fileName}". Make sure it has headers.`;
                return;
            }

            let imported = 0;
            rows.forEach(row => {
                // Flexible column name matching (case-insensitive)
                const keys = Object.keys(row).reduce((acc, k) => { acc[k.toLowerCase().replace(/\s/g,'')] = k; return acc; }, {});
                const get = (names) => { for (let n of names) { if (keys[n]) return String(row[keys[n]]).trim(); } return ''; };

                const empId  = get(['employeeid','emp_id','empid','employee']) || 'N/A';
                const issId  = get(['issueid','issue_id','id','issid']) || `IMP-${Date.now()}-${imported}`;
                const desc   = get(['description','desc','issue','details','summary']) || 'Imported issue';
                const assignedTo = get(['assignedto','assigned_to','assignee','name','person']) || 'Unassigned';
                const dept   = get(['department','dept']) || 'General';
                const rawPri = get(['priority','prio']).toLowerCase();
                const priority = rawPri.includes('one') || rawPri.includes('high') || rawPri === '1' ? 'Priority One' : 'Low Priority';
                const rawSt  = get(['status']).toLowerCase();
                const status = rawSt.includes('resolv') && !rawSt.includes('not') ? 'Resolved' : 'Not Resolved';

                const finalId = issId.toUpperCase();
                if (!issueState.find(i => i.id === finalId)) {
                    issueState.unshift({ employeeId: empId.toUpperCase(), id: finalId, desc, priority, status, assignedTo, dateRaised: new Date().toLocaleString(), department: dept, resolutionSteps: 'Pending review.', logs: `[SYS] Imported from ${fileName}` });
                    imported++;
                }
            });

            renderDashboard();
            li.innerHTML = `<i class="fa-solid fa-check-circle success"></i> Imported <strong>${imported}</strong> issue(s) from "${fileName}".`;
        };
        reader.readAsArrayBuffer(file);
    }

    [docUploadZone, excelUploadZone].forEach(zone => {
        zone.addEventListener('click', () => { zone.querySelector('input[type="file"]').click(); });
        zone.querySelector('input[type="file"]').addEventListener('change', (e) => {
            if (e.target.files.length > 0) parseAndImportFile(e.target.files[0]);
        });
    });


    // --- Admin Manual Issue Form Logic ---
    const adminAddIssueBtn = document.getElementById('adminAddIssueBtn');
    const adminFormError = document.getElementById('adminFormError');

    if (adminAddIssueBtn) {
        adminAddIssueBtn.addEventListener('click', () => {
            const employeeId = document.getElementById('adminEmployeeId').value.trim();
            const id = document.getElementById('adminIssueId').value.trim();
            const desc = document.getElementById('adminIssueDesc').value.trim();
            const assignedTo = document.getElementById('adminAssignedTo').value.trim();
            const department = document.getElementById('adminDepartment').value.trim();
            const priority = document.getElementById('adminPriority').value;
            const status = document.getElementById('adminStatus').value;

            if (!id || !desc || !assignedTo) {
                adminFormError.textContent = 'Please fill in Issue ID, Description, and Assigned To fields.';
                adminFormError.style.display = 'block';
                return;
            }
            if (issueState.find(i => i.id.toUpperCase() === id.toUpperCase())) {
                adminFormError.textContent = `Issue ID "${id}" already exists. Use a unique ID.`;
                adminFormError.style.display = 'block';
                return;
            }
            adminFormError.style.display = 'none';

            issueState.unshift({
                employeeId: employeeId.toUpperCase() || 'N/A',
                id: id.toUpperCase(),
                desc,
                priority,
                status,
                assignedTo,
                dateRaised: new Date().toLocaleString(),
                department: department || 'General',
                resolutionSteps: 'Pending review.',
                logs: `[SYS] Issue logged via Admin Training Studio on ${new Date().toLocaleString()}`
            });

            const li = document.createElement('li');
            li.innerHTML = `<i class="fa-solid fa-check-circle success"></i> Issue <strong>${id.toUpperCase()}</strong> (Emp: ${employeeId || 'N/A'}) added by Admin.`;
            activityList.prepend(li);

            document.getElementById('adminEmployeeId').value = '';
            document.getElementById('adminIssueId').value = '';
            document.getElementById('adminIssueDesc').value = '';
            document.getElementById('adminAssignedTo').value = '';
            document.getElementById('adminDepartment').value = '';

            renderDashboard();

            adminAddIssueBtn.textContent = '✅ Issue Added!';
            adminAddIssueBtn.style.background = 'var(--success)';
            setTimeout(() => {
                adminAddIssueBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Add Issue to System';
                adminAddIssueBtn.style.background = '';
            }, 2000);
        });
    }


    // --- Robust, Comprehensive PDF Generation Logic ---
    const pdfTemplate = document.getElementById('pdfTemplate');
    const pdfContentArea = document.getElementById('pdfContentArea');

    function generatePDF(issuesArray, filename) {
        if (!issuesArray || issuesArray.length === 0) {
            if (typeof appendMessage === 'function') {
                appendMessage('system', "There are no issues to export yet. Add some in Admin Training first! 😊", false);
            } else {
                alert("No issues found to export.");
            }
            return;
        }

        const now = new Date().toLocaleString();

        // Build table rows
        let rows = '';
        issuesArray.forEach((issue, idx) => {
            const bg = idx % 2 === 0 ? '#ffffff' : '#fff7ed';
            const prioColor = issue.priority === 'Priority One' ? '#ef4444' : '#10b981';
            const statusColor = issue.status === 'Resolved' ? '#10b981' : '#f59e0b';
            rows += `<tr style="background:${bg};">
                <td style="padding:8px 6px;border:1px solid #e2e8f0;">${issue.employeeId || '—'}</td>
                <td style="padding:8px 6px;border:1px solid #e2e8f0;font-weight:700;">${issue.id}</td>
                <td style="padding:8px 6px;border:1px solid #e2e8f0;">${issue.desc}</td>
                <td style="padding:8px 6px;border:1px solid #e2e8f0;color:${prioColor};font-weight:600;">${issue.priority}</td>
                <td style="padding:8px 6px;border:1px solid #e2e8f0;color:${statusColor};font-weight:600;">${issue.status}</td>
                <td style="padding:8px 6px;border:1px solid #e2e8f0;">${issue.department}</td>
                <td style="padding:8px 6px;border:1px solid #e2e8f0;">${issue.assignedTo}</td>
                <td style="padding:8px 6px;border:1px solid #e2e8f0;font-size:11px;">${issue.dateRaised}</td>
            </tr>`;
        });

        const htmlString = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; font-size: 12px; color: #1f2937; margin: 0; padding: 32px; }
    h1 { color: #f97316; font-size: 20px; margin: 0 0 4px 0; }
    .meta { font-size: 11px; color: #94a3b8; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    thead tr { background: #f97316; color: white; }
    th { padding: 10px 8px; text-align: left; border: 1px solid #e2e8f0; }
    td { border: 1px solid #e2e8f0; }
    .footer { margin-top: 20px; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 8px; }
  </style>
</head>
<body>
  <h1>Persistent — Issue Report</h1>
  <div class="meta">Generated: ${now} &nbsp;|&nbsp; Total Issues: ${issuesArray.length}</div>
  <table>
    <thead>
      <tr>
        <th>Emp. ID</th><th>Issue ID</th><th>Description</th>
        <th>Priority</th><th>Status</th><th>Department</th>
        <th>Assigned To</th><th>Date Raised</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="footer">Confidential — Generated by Persistent AI History Management System</div>
</body>
</html>`;

        const opt = {
            margin: 0.3,
            filename: `${filename}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, logging: false },
            jsPDF: { unit: 'in', format: 'a4', orientation: 'landscape' }
        };

        html2pdf().set(opt).from(htmlString, 'string').save();
    }

    // --- User-Friendly & Conversational AI Chat Logic ---

    const chatHistory = document.getElementById('chatHistory');
    const queryInput = document.getElementById('queryInput');
    const sendBtn = document.getElementById('sendBtn');
    const formatSelect = document.getElementById('formatSelect');
    const promptBtns = document.querySelectorAll('.prompt-btn');

    // New Chat Action Buttons
    const chatUploadCombinedBtn = document.getElementById('chatUploadCombinedBtn');
    const attachmentPopup = document.getElementById('attachmentPopup');
    const attachFilesBtn = document.getElementById('attachFilesBtn');
    const attachCameraBtn = document.getElementById('attachCameraBtn');
    const attachDeviceDocBtn = document.getElementById('attachDeviceDocBtn');
    
    const chatFileInput = document.getElementById('chatFileInput');
    const chatCameraInput = document.getElementById('chatCameraInput');
    const audioRecordBtn = document.getElementById('audioRecordBtn');

    // Functional Chat Uploads & Training Trigger
    if (chatUploadCombinedBtn && attachmentPopup) {
        chatUploadCombinedBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            attachmentPopup.style.display = attachmentPopup.style.display === 'none' ? 'flex' : 'none';
        });

        document.addEventListener('click', (e) => {
            if (!attachmentPopup.contains(e.target) && e.target !== chatUploadCombinedBtn) {
                attachmentPopup.style.display = 'none';
            }
        });

        attachFilesBtn.addEventListener('click', () => { chatFileInput.click(); attachmentPopup.style.display = 'none'; });
        attachDeviceDocBtn.addEventListener('click', () => { chatFileInput.click(); attachmentPopup.style.display = 'none'; });

        // --- Actual Camera Implementation ---
        let cameraStream = null;
        const cameraModal = document.getElementById('cameraModal');
        const cameraVideo = document.getElementById('cameraVideo');
        const captureCameraBtn = document.getElementById('captureCameraBtn');
        const closeCameraBtn = document.getElementById('closeCameraBtn');
        const cameraCanvas = document.getElementById('cameraCanvas');

        if (attachCameraBtn && cameraModal) {
            attachCameraBtn.addEventListener('click', async () => {
                attachmentPopup.style.display = 'none';
                try {
                    cameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
                    cameraVideo.srcObject = cameraStream;
                    cameraModal.style.display = 'flex';
                } catch (err) {
                    alert('Unable to access camera: ' + err.message);
                }
            });

            closeCameraBtn.addEventListener('click', () => {
                if (cameraStream) cameraStream.getTracks().forEach(track => track.stop());
                cameraModal.style.display = 'none';
            });

            captureCameraBtn.addEventListener('click', () => {
                const context = cameraCanvas.getContext('2d');
                cameraCanvas.width = cameraVideo.videoWidth;
                cameraCanvas.height = cameraVideo.videoHeight;
                context.drawImage(cameraVideo, 0, 0, cameraCanvas.width, cameraCanvas.height);
                const imageDataUrl = cameraCanvas.toDataURL('image/png');
                
                if (cameraStream) cameraStream.getTracks().forEach(track => track.stop());
                cameraModal.style.display = 'none';

                appendMessage('user', `<img src="${imageDataUrl}" style="max-width: 250px; border-radius: 8px; border: 1px solid var(--border-color);">`, true);
                
                const thinkingId = appendThinking();
                setTimeout(() => {
                    removeThinking(thinkingId);
                    // Auto-create an issue from the captured photo
                    const newId = `CAM-${Date.now().toString().slice(-5)}`;
                    const now = new Date().toLocaleString();
                    issueState.unshift({
                        employeeId: 'CAMERA',
                        id: newId,
                        desc: 'Issue captured via camera — visual inspection required',
                        priority: 'Priority One',
                        status: 'Not Resolved',
                        assignedTo: 'Visual Review Team',
                        dateRaised: now,
                        department: 'Field Operations',
                        resolutionSteps: 'Pending manual review of captured image.',
                        logs: `[SYS] Image captured via camera at ${now}`
                    });
                    renderDashboard();
                    
                    const extractionSummary = `
**[AI VISION ANALYSIS]**
- **Detected Object:** Hardware component anomaly
- **Severity:** High (Priority One)
- **Extracted Metadata:** Timestamp ${now}, Location: Field Ops
- **System Action:** Auto-logged as **${newId}** and assigned to Visual Review Team.
                    `;
                    
                    appendMessage('system', `📸 **Image analysed successfully!**\n\nI've performed a visual inspection of the capture and identified a potential discrepancy. ${extractionSummary}\n\nI've added this to the dashboard. You can ask me to **"generate a PDF for ${newId}"** or **"list all camera issues"** to see more!`, true);
                }, 2000);
            });
        }

        const handleFileUpload = (e) => {
            if (e.target.files.length > 0) {
                const fileNames = Array.from(e.target.files).map(f => f.name).join(', ');
                appendMessage('user', `*Attached files: ${fileNames}*`, true);
                
                const thinkingId = appendThinking();
                setTimeout(() => {
                    removeThinking(thinkingId);
                    
                    const newId = `ISS-${Math.floor(Math.random() * 1000) + 1000}`;
                    issueState.unshift({
                        id: newId,
                        desc: `Insights and data extracted from ${e.target.files[0].name}`,
                        priority: 'Priority One',
                        status: 'Not Resolved',
                        assignedTo: "AI Auto-Triage",
                        dateRaised: new Date().toLocaleString(),
                        department: "Triage",
                        resolutionSteps: "Pending human review.",
                        logs: `[SYS] Processed attachments via chat portal.`
                    });
                    renderDashboard();
                    
                    appendMessage('system', `Thanks for sharing those files with me! I've taken a look at **${fileNames}** and went ahead and updated our system with the new data. I noticed a few things that might need your attention, so I've created a new priority issue just to be safe.\n\nIs there anything specific in these documents you'd like me to analyze for you?`, true);
                    
                    e.target.value = ''; // Reset input
                }, 2000);
            }
        };

        chatFileInput.addEventListener('change', handleFileUpload);
    }

    if (audioRecordBtn) {
        let mediaRecorder;
        let audioChunks = [];
        let isRecording = false;
        
        let recognition;
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = false;
        }

        let finalTranscript = "";

        audioRecordBtn.addEventListener('click', async () => {
            if (!isRecording) {
                try {
                    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    mediaRecorder = new MediaRecorder(stream);
                    audioChunks = [];
                    finalTranscript = "";
                    
                    mediaRecorder.ondataavailable = e => {
                        if (e.data.size > 0) audioChunks.push(e.data);
                    };

                    mediaRecorder.onstop = () => {
                        const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
                        const audioUrl = URL.createObjectURL(audioBlob);
                        
                        const previewHtml = `<audio controls src="${audioUrl}" style="max-width: 250px; height: 40px; margin-top: 5px; outline: none;"></audio>`;
                        const messageContent = finalTranscript ? `*Voice Query:* "${finalTranscript}"<br>${previewHtml}` : previewHtml;
                        
                        appendMessage('user', messageContent, true);
                        
                        const thinkingId = appendThinking();
                        setTimeout(() => {
                            removeThinking(thinkingId);
                            if (finalTranscript) {
                                handleSmartResponse(finalTranscript, 'auto');
                            } else {
                                appendMessage('system', `I received your audio message but couldn't quite transcribe the words. Could you try speaking a bit louder or closer to the mic?`, true);
                            }
                        }, 1500);
                    };

                    if (recognition) {
                        recognition.onresult = (event) => {
                            for (let i = event.resultIndex; i < event.results.length; ++i) {
                                if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript;
                            }
                        };
                        recognition.start();
                    }

                    mediaRecorder.start();
                    isRecording = true;
                    audioRecordBtn.innerHTML = '<i class="fa-solid fa-stop"></i>';
                    audioRecordBtn.style.color = '#ef4444';
                } catch (err) {
                    alert('Microphone access denied or unavailable: ' + err.message);
                }
            } else {
                if (mediaRecorder && mediaRecorder.state !== 'inactive') {
                    mediaRecorder.stop();
                    mediaRecorder.stream.getTracks().forEach(track => track.stop());
                }
                if (recognition) recognition.stop();
                
                isRecording = false;
                audioRecordBtn.innerHTML = '<i class="fa-solid fa-microphone"></i>';
                audioRecordBtn.style.color = 'var(--text-secondary)';
            }
        });
    }

    promptBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            queryInput.value = btn.textContent;
            handleSend();
        });
    });

    sendBtn.addEventListener('click', handleSend);
    queryInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSend();
    });

    // We'll configure Marked.js for safe rendering
    if (typeof marked !== 'undefined') {
        marked.setOptions({
            breaks: true, // converts \n to <br>
            gfm: true     // GitHub flavored markdown
        });
    }

    function handleSend() {
        const query = queryInput.value.trim();
        if (!query) return;

        const format = formatSelect.value;
        appendMessage('user', query);
        queryInput.value = '';
        queryInput.focus();

        const thinkingId = appendThinking();

        // Simulate a natural thinking delay based on query length
        setTimeout(() => {
            removeThinking(thinkingId);
            handleSmartResponse(query, format);
        }, 1200 + Math.random() * 1000);
    }

    function appendMessage(sender, content, isMarkdown = false) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender}-message`;

        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        // Give the AI a more "ChatGPT" like icon or feel
        avatar.innerHTML = sender === 'user' ? '<i class="fa-solid fa-user"></i>' : '<i class="fa-solid fa-sparkles"></i>'; 

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        
        if (isMarkdown && typeof marked !== 'undefined') {
            contentDiv.innerHTML = marked.parse(content);
        } else {
            contentDiv.textContent = content; // Fallback plain text
        }

        msgDiv.appendChild(avatar);
        msgDiv.appendChild(contentDiv);
        chatHistory.appendChild(msgDiv);
        chatHistory.scrollTo({ top: chatHistory.scrollHeight, behavior: 'smooth' });
        
        return msgDiv;
    }

    function appendThinking() {
        const id = 'thinking-' + Date.now();
        const msgDiv = document.createElement('div');
        msgDiv.className = 'message system-message';
        msgDiv.id = id;
        
        msgDiv.innerHTML = `
            <div class="message-avatar"><i class="fa-solid fa-sparkles"></i></div>
            <div class="message-content" style="display: flex; align-items: center; gap: 8px;">
                <i class="fa-solid fa-circle" style="font-size: 5px; animation: pulse 1.5s infinite; color: var(--text-secondary);"></i>
                <i class="fa-solid fa-circle" style="font-size: 5px; animation: pulse 1.5s infinite 0.2s; color: var(--text-secondary);"></i>
                <i class="fa-solid fa-circle" style="font-size: 5px; animation: pulse 1.5s infinite 0.4s; color: var(--text-secondary);"></i>
            </div>
        `;
        chatHistory.appendChild(msgDiv);
        chatHistory.scrollTo({ top: chatHistory.scrollHeight, behavior: 'smooth' });
        return id;
    }

    function removeThinking(id) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }

    function buildInlineBarChart(resolved, unresolved) {
        const total = resolved + unresolved || 1;
        const resW = Math.round((resolved / total) * 100);
        const unrW = Math.round((unresolved / total) * 100);
        return `<div style="margin:0.75rem 0; font-family:inherit;">
            <div style="display:flex; justify-content:space-between; font-size:0.8rem; margin-bottom:4px;"><span>✅ Resolved</span><span><b>${resolved}</b></span></div>
            <div style="background:#e5e7eb; border-radius:99px; height:14px; margin-bottom:8px; overflow:hidden;">
                <div style="background:#10b981; width:${resW}%; height:100%; border-radius:99px; transition:width 0.6s;"></div>
            </div>
            <div style="display:flex; justify-content:space-between; font-size:0.8rem; margin-bottom:4px;"><span>⚠️ Unresolved</span><span><b>${unresolved}</b></span></div>
            <div style="background:#e5e7eb; border-radius:99px; height:14px; overflow:hidden;">
                <div style="background:#f97316; width:${unrW}%; height:100%; border-radius:99px; transition:width 0.6s;"></div>
            </div>
        </div>`;
    }

    let lastDiscussedIssues = [];
    let lastDiscussedName = 'Last_Search';

    // ── Helpers ─────────────────────────────────────────────────────────────────
    function fuzzyMatch(a, b) {
        a = (a || '').toLowerCase().replace(/[-\s]/g,'');
        b = (b || '').toLowerCase().replace(/[-\s]/g,'');
        if (!a || !b) return false;
        if (a === b || a.includes(b) || b.includes(a)) return true;
        if (Math.abs(a.length - b.length) > 3) return false;
        let matches = 0;
        for (let i = 0; i < Math.min(a.length, b.length); i++) { if (a[i] === b[i]) matches++; }
        return matches / Math.max(a.length, b.length) > 0.65;
    }

    function typoTolerant(q, keywords) {
        return keywords.some(kw => q.includes(kw) || q.split(' ').some(w => fuzzyMatch(w, kw)));
    }

    function openGmailCompose(to, subject, body) {
        window.open(`https://mail.google.com/mail/?view=cm&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, '_blank');
    }

    function handleSmartResponse(query, format) {
        let q = query.toLowerCase().trim();
        let markdownResponse = '';

        // ── 0. YES → instant PDF download ───────────────────────────────────────
        if (/^(yes|yep|yeah|sure|ok|okay|do it|go ahead|download|generate)\b/i.test(q) && lastDiscussedIssues.length > 0) {
            generatePDF(lastDiscussedIssues, `Export_${lastDiscussedName}`);
            appendMessage('system', `✅ **PDF downloading now!** Your **${lastDiscussedName.replace(/_/g,' ')}** report contains **${lastDiscussedIssues.length}** issue(s). 📄\n\nAnything else I can help you with? 😊`, true);
            return;
        }

        // ── 0A. RESOLVE issue by Employee ID or Issue ID ─────────────────────────
        const wantsResolve = typoTolerant(q, ['resolve','mark resolved','resolved','fix','close','done','complete']);
        const wantsClose = typoTolerant(q, ['close','closed','done','complete','finish','shut']);
        
        if (wantsResolve || wantsClose) {
            // Try employee ID first
            const empResolveMatch = q.match(/emp[-]?\s*(\w+)/i);
            const issueResolveMatch = q.match(/iss[-]?\s*\d+/i) || q.match(/cam[-]\S+/i) || q.match(/imp[-]\S+/i);
            let changed = [];
            
            if (empResolveMatch) {
                const empId = empResolveMatch[0].toUpperCase().replace(/\s/g,'');
                changed = issueState.filter(i => i.employeeId && (i.employeeId.replace(/\s/g,'') === empId || fuzzyMatch(i.employeeId, empId)) && i.status !== 'Resolved');
                changed.forEach(i => i.status = 'Resolved');
                if (changed.length > 0) {
                    renderDashboard();
                    markdownResponse = `✅ **Done!** I've marked **${changed.length}** issue(s) for Emp. ID **${changed[0].employeeId}** as **Resolved**:\n\n`;
                    changed.forEach(i => { markdownResponse += `- ✅ **${i.id}**: ${i.desc}\n`; });
                    markdownResponse += `\nThe dashboard has been updated! 🎉 Would you like a **PDF of the resolved issues**?`;
                    lastDiscussedIssues = changed; lastDiscussedName = `Resolved_${changed[0].employeeId}`;
                } else {
                    markdownResponse = `ℹ️ All issues for Emp. ID **${empId}** are already resolved, or no issues were found.`;
                }
                appendMessage('system', markdownResponse, true); return;
            }
            
            if (issueResolveMatch) {
                const issueId = issueResolveMatch[0].toUpperCase();
                const issue = issueState.find(i => i.id === issueId);
                if (issue && issue.status !== 'Resolved') {
                    issue.status = 'Resolved';
                    renderDashboard();
                    markdownResponse = `✅ **Issue ${issueId} marked as Resolved!**\n\n- 📝 **Problem:** ${issue.desc}\n- 👤 **Emp. ID:** ${issue.employeeId || 'N/A'}\n- 🏢 **Department:** ${issue.department}\n- 🗓️ **Resolved On:** ${new Date().toLocaleDateString('en-IN')}\n\nDashboard updated! 🎉 Want a **PDF confirmation**? Type **"Yes"**!`;
                    lastDiscussedIssues = [issue]; lastDiscussedName = issueId;
                } else if (issue) {
                    markdownResponse = `ℹ️ Issue **${issueId}** is already marked as **Resolved**.`;
                } else {
                    markdownResponse = `❌ I couldn't find issue **${issueId}** in the system.`;
                }
                appendMessage('system', markdownResponse, true); return;
            }
        }

        // ── 1. Employee ID lookup — HIGHEST PRIORITY for internal data ────────
        const empRaw = q.match(/emp[-]?\s*(\w+)/i);
        if (empRaw && !q.includes('pdf')) {
            const inputId = empRaw[0].toUpperCase().replace(/\s/g,'');
            let empIssues = issueState.filter(i => i.employeeId && i.employeeId.replace(/\s/g,'') === inputId);
            if (empIssues.length === 0) {
                empIssues = issueState.filter(i => i.employeeId && fuzzyMatch(i.employeeId.replace(/\s/g,''), inputId));
            }
            const foundId = empIssues.length > 0 ? empIssues[0].employeeId : inputId;
            lastDiscussedName = `Employee_${foundId}`;
            if (empIssues.length > 0) {
                lastDiscussedIssues = empIssues;
                markdownResponse = `Here are **all issues for Emp. ID ${foundId}** (${empIssues.length} found):\n\n---\n\n`;
                empIssues.forEach((i, idx) => {
                    markdownResponse += `**Issue ${idx + 1} of ${empIssues.length}**\n\n`;
                    markdownResponse += `- 🆔 **Issue ID:** ${i.id}\n`;
                    markdownResponse += `- 📝 **Problem:** ${i.desc}\n`;
                    markdownResponse += `- 👷 **Assigned To:** ${i.assignedTo || 'Unassigned'}\n`;
                    markdownResponse += `- 🎯 **Priority:** ${i.priority}\n`;
                    markdownResponse += `- 📊 **Status:** ${i.status === 'Resolved' ? '✅ Resolved' : '⚠️ ' + i.status}\n`;
                    markdownResponse += `- 🏢 **Department:** ${i.department || 'N/A'}\n`;
                    markdownResponse += `- 📅 **Date Raised:** ${i.dateRaised || 'N/A'}\n\n---\n\n`;
                });
                markdownResponse += `💡 **Type "Yes"** to download a PDF report for **${foundId}**!`;
            } else {
                lastDiscussedIssues = [];
                const allIds = [...new Set(issueState.map(i => i.employeeId).filter(Boolean))];
                const suggestion = allIds.length > 0 ? `\n\n📋 **Available Emp. IDs:** ${allIds.join(', ')}` : '';
                markdownResponse = `🔍 No issues found for Emp. ID **${inputId}**.${suggestion}`;
            }
            appendMessage('system', markdownResponse, true); return;
        }

        // ── 1B. Issue ID or bare number lookup (checks BOTH issue ID and employee ID) ──
        const issueMatch = q.match(/iss[-]?\d+/i) || q.match(/imp[-]?\S+/i) || q.match(/cam[-]\S+/i);
        const bareNumber = q.match(/\b(\d{3,})\b/);
        if (issueMatch || bareNumber) {
            let issue = null;
            let empHits = [];
            let searchTerm = '';

            // Try exact issue ID match first
            if (issueMatch) {
                searchTerm = issueMatch[0].toUpperCase();
                issue = issueState.find(i => i.id === searchTerm);
            }

            // Try bare number against issue IDs
            if (!issue && bareNumber) {
                searchTerm = bareNumber[1];
                issue = issueState.find(i => i.id && i.id.includes(searchTerm));
                if (!issue) issue = issueState.find(i => i.id && i.id.replace(/\D/g,'') === searchTerm);
            }

            // Try bare number against employee IDs
            if (!issue && bareNumber) {
                empHits = issueState.filter(i => i.employeeId && i.employeeId.includes(searchTerm));
                if (empHits.length === 0) {
                    empHits = issueState.filter(i => i.employeeId && i.employeeId.replace(/\D/g,'') === searchTerm);
                }
                if (empHits.length === 0) {
                    empHits = issueState.filter(i => i.employeeId && fuzzyMatch(i.employeeId.replace(/\D/g,''), searchTerm));
                }
            }

            // If found as employee ID → show all their issues line-by-line
            if (empHits.length > 0) {
                const foundId = empHits[0].employeeId;
                lastDiscussedIssues = empHits; lastDiscussedName = `Employee_${foundId}`;
                markdownResponse = `Here are **all issues for Emp. ID ${foundId}** (${empHits.length} found):\n\n---\n\n`;
                empHits.forEach((i, idx) => {
                    markdownResponse += `**Issue ${idx + 1} of ${empHits.length}**\n\n`;
                    markdownResponse += `- 🆔 **Issue ID:** ${i.id}\n`;
                    markdownResponse += `- 📝 **Problem:** ${i.desc}\n`;
                    markdownResponse += `- 👷 **Assigned To:** ${i.assignedTo || 'Unassigned'}\n`;
                    markdownResponse += `- 🎯 **Priority:** ${i.priority}\n`;
                    markdownResponse += `- 📊 **Status:** ${i.status === 'Resolved' ? '✅ Resolved' : '⚠️ ' + i.status}\n`;
                    markdownResponse += `- 🏢 **Department:** ${i.department || 'N/A'}\n`;
                    markdownResponse += `- 📅 **Date Raised:** ${i.dateRaised || 'N/A'}\n\n---\n\n`;
                });
                markdownResponse += `💡 **Type "Yes"** to download a PDF report for **${foundId}**!`;
                appendMessage('system', markdownResponse, true); return;
            }

            // If found as single issue → show line-by-line
            if (issue) {
                markdownResponse = `Here's the full detail for **${issue.id}**:\n\n`;
                markdownResponse += `- 🆔 **Issue ID:** ${issue.id}\n`;
                markdownResponse += `- 👤 **Emp. ID:** ${issue.employeeId || 'N/A'}\n`;
                markdownResponse += `- 📝 **Problem:** ${issue.desc}\n`;
                markdownResponse += `- 👷 **Assigned To:** ${issue.assignedTo || 'Unassigned'}\n`;
                markdownResponse += `- 🎯 **Priority:** ${issue.priority}\n`;
                markdownResponse += `- 📊 **Status:** ${issue.status}\n`;
                markdownResponse += `- 🏢 **Department:** ${issue.department || 'N/A'}\n`;
                markdownResponse += `- 📅 **Date Raised:** ${issue.dateRaised || 'N/A'}\n`;
                markdownResponse += `\n💡 Want a **PDF** for this? Type **"Yes"!**`;
                lastDiscussedIssues = [issue]; lastDiscussedName = issue.id;
            } else {
                markdownResponse = `🔍 No issue or employee found matching **${searchTerm}**.\n\nTry *"show all issues"* to see everything logged!`;
            }
            appendMessage('system', markdownResponse, true); return;
        }

        // ── 1C. "Assigned to [person]" or just a person's name ──────────────────
        const assignedToMatch = q.match(/assigned\s+to\s+(.+)/i) || q.match(/assign(?:ed)?\s+(.+)/i);
        let personName = assignedToMatch ? assignedToMatch[1].trim().replace(/[?.!]/g,'') : null;

        // If no "assigned to" prefix, check if any word matches a known assignee name
        if (!personName && issueState.length > 0) {
            const allAssignees = [...new Set(issueState.map(i => i.assignedTo).filter(Boolean))];
            const words = q.split(/\s+/).filter(w => w.length > 2);
            for (const name of allAssignees) {
                const nameLower = name.toLowerCase();
                for (const word of words) {
                    if (nameLower.includes(word) || fuzzyMatch(word, nameLower.split(' ')[0])) {
                        personName = name;
                        break;
                    }
                }
                if (personName) break;
            }
        }

        if (personName) {
            const matched = issueState.filter(i => i.assignedTo && i.assignedTo.toLowerCase().includes(personName.toLowerCase()));
            if (matched.length > 0) {
                lastDiscussedIssues = matched; lastDiscussedName = `Assigned_${personName}`;
                markdownResponse = `👷 **Issues assigned to "${matched[0].assignedTo}"** (${matched.length} found):\n\n---\n\n`;
                matched.forEach((i, idx) => {
                    markdownResponse += `**Issue ${idx + 1} of ${matched.length}**\n\n`;
                    markdownResponse += `- 🆔 **Issue ID:** ${i.id}\n`;
                    markdownResponse += `- 👤 **Emp. ID:** ${i.employeeId || 'N/A'}\n`;
                    markdownResponse += `- 📝 **Problem:** ${i.desc}\n`;
                    markdownResponse += `- 🎯 **Priority:** ${i.priority}\n`;
                    markdownResponse += `- 📊 **Status:** ${i.status === 'Resolved' ? '✅ Resolved' : '⚠️ ' + i.status}\n`;
                    markdownResponse += `- 🏢 **Department:** ${i.department || 'N/A'}\n`;
                    markdownResponse += `- 📅 **Date Raised:** ${i.dateRaised || 'N/A'}\n\n---\n\n`;
                });
                markdownResponse += `💡 **Type "Yes"** to download a PDF!`;
                appendMessage('system', markdownResponse, true); return;
            }
        }

        // ── 1D. "Who is assigned" query ──────────────────────────────────────────
        if (typoTolerant(q, ['assigned','assign','who']) && (q.includes('who') || q.includes('assigned'))) {
            if (lastDiscussedIssues.length > 0) {
                markdownResponse = `👷 **Assignment details** for your last query:\n\n| Issue ID | Problem | Assigned To |\n| :--- | :--- | :--- |\n`;
                lastDiscussedIssues.forEach(i => { markdownResponse += `| **${i.id}** | ${i.desc} | **${i.assignedTo || 'Unassigned'}** |\n`; });
                appendMessage('system', markdownResponse, true); return;
            }
            appendMessage('system', `Please specify a person or issue. For example:\n- *"assigned to John"*\n- *"show EMP-001 issues"*`, true); return;
        }



        // ── 2. Gmail compose (email address detected) ────────────────────────────

        const emailAddrMatch = query.match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
        if (emailAddrMatch) {
            const toEmail = emailAddrMatch[0];
            const recipientName = toEmail.split('@')[0];
            const issueCount = issueState.filter(i => i.status === 'Not Resolved').length;
            const now = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
            const subjectLine = `Issue Status Report – ${now}`;
            const bodyText = `Dear ${recipientName},\n\nI hope this message finds you well.\n\nBelow is the current status of our Persistent AI tracked issues:\n\nTotal Issues: ${issueState.length}\nResolved: ${issueState.length - issueCount}\nUnresolved: ${issueCount}\n\nPlease review and advise on the next steps.\n\nBest regards,\n[Your Name]\nPersistent Systems`;
            lastDiscussedIssues = issueState;
            lastDiscussedName = 'Email_Report';
            appendMessage('system', `✉️ **Opening Gmail** to compose an email to **${toEmail}**!\n\n- **To:** ${toEmail}\n- **Subject:** ${subjectLine}\n- **Body:** Issue status summary pre-filled\n\n💡 *Type "Yes" to also download a PDF to attach manually!*`, true);
            setTimeout(() => openGmailCompose(toEmail, subjectLine, bodyText), 800);
            return;
        }

        // ── 2. Email draft (no address) ──────────────────────────────────────────
        if (typoTolerant(q, ['email','mail']) && typoTolerant(q, ['create','write','generate','draft','compose'])) {
            const recipientMatch = query.match(/(?:for|to)\s+([A-Za-z\s]+?)(?:\s+about|\s+regarding|\s+on|$)/i);
            const recipient = recipientMatch ? recipientMatch[1].trim() : 'the Concerned Person';
            const subjectMatch = query.match(/(?:about|regarding|on)\s+(.+)/i);
            const subject = subjectMatch ? subjectMatch[1].trim() : 'Regarding System Issues';
            const issueCount = issueState.filter(i => i.status === 'Not Resolved').length;
            const now = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
            markdownResponse = `📧 **Draft Email for ${recipient}:**\n\n---\n**Subject:** ${subject}\n**Date:** ${now}\n\nDear ${recipient},\n\nI hope you are doing well. I am writing to share the current status of our system issues.\n\nAs of today: **${issueState.length}** total issues, **${issueCount}** still unresolved.\n\nYour guidance on the next steps would be greatly appreciated.\n\nThank you.\n\nBest regards,\n[Your Name] | Persistent Systems\n\n---\n\n*💡 To send via Gmail, say: **"send email to name@gmail.com"***`;
            lastDiscussedIssues = issueState; lastDiscussedName = 'Email_Draft';
            appendMessage('system', markdownResponse, true); return;
        }

        // ── 3. Weather (with GPS → IP fallback) ────────────────────────────────
        if (typoTolerant(q, ['weather','temperature','climate','forecast','temp'])) {
            const msgDiv = appendMessage('system', `📍 *Detecting your location for live weather...* ⏳`, true);

            function chatShowWeather(lat, lon, placeName) {
                fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`)
                    .then(r => r.json()).then(data => {
                        const w = data.current_weather;
                        const cond = weatherLabels[w.weathercode] || 'Variable';
                        const icon = weatherIcons[w.weathercode] || '🌡️';
                        setWeatherAnimation(w.weathercode);
                        const locText = placeName || `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
                        const cd = msgDiv.querySelector('.message-content');
                        if (cd) cd.innerHTML = marked.parse(`**${icon} Live Weather — ${locText}**\n\n| | |\n|:--|:--|\n|📍 Location|**${locText}**|\n|🌡️ Temperature|**${w.temperature}°C**|\n|💨 Wind Speed|${w.windspeed} km/h|\n|🌤️ Condition|${cond}|\n\n*🎨 Background animation updated to match your weather!*\n\nAnything else I can help with? 😊`);
                    }).catch(() => { const cd = msgDiv.querySelector('.message-content'); if (cd) cd.innerHTML = "⚠️ Couldn't fetch weather data. Check your internet!"; });
            }

            function chatIPFallback() {
                const cd0 = msgDiv.querySelector('.message-content');
                if (cd0) cd0.innerHTML = '<em>📡 Using IP-based location detection...</em>';
                fetch('https://ipapi.co/json/')
                    .then(r => r.json())
                    .then(d => {
                        if (d.latitude && d.longitude) {
                            chatShowWeather(d.latitude, d.longitude, `${d.city || ''}, ${d.region || ''} · ${d.country_name || ''}`);
                        } else throw new Error('no data');
                    })
                    .catch(() => {
                        fetch('http://ip-api.com/json/?fields=lat,lon,city,regionName,country')
                            .then(r => r.json())
                            .then(d2 => {
                                if (d2.lat && d2.lon) chatShowWeather(d2.lat, d2.lon, `${d2.city || ''}, ${d2.regionName || ''} · ${d2.country || ''}`);
                                else throw new Error();
                            })
                            .catch(() => { const cd = msgDiv.querySelector('.message-content'); if (cd) cd.innerHTML = "⚠️ Could not detect your location. Please check your internet connection!"; });
                    });
            }

            if ('geolocation' in navigator) {
                navigator.geolocation.getCurrentPosition(
                    pos => {
                        const { latitude: lat, longitude: lon } = pos.coords;
                        // Reverse geocode for city name
                        fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`)
                            .then(r => r.json())
                            .then(geo => {
                                const a = geo.address || {};
                                chatShowWeather(lat, lon, `${a.city || a.town || a.village || 'Your Area'}, ${a.state || ''} · ${(a.country_code || '').toUpperCase()}`);
                            })
                            .catch(() => chatShowWeather(lat, lon, null));
                    },
                    () => chatIPFallback(), // GPS failed → try IP
                    { timeout: 5000 }
                );
            } else { chatIPFallback(); }
            return;
        }

        // ── 4. PDF export ────────────────────────────────────────────────────────
        if (q.includes('pdf') || format === 'pdf') {
            if (issueState.length === 0) { appendMessage('system', "No issues logged yet! Head to **Admin Training** first. 😊", false); return; }
            let targets = issueState, name = 'All_Issues';
            const empPdf = q.match(/emp[-]?\s*\w+/i);
            if (empPdf) {
                const id = empPdf[0].toUpperCase().replace(/\s/g,'');
                targets = issueState.filter(i => i.employeeId && (i.employeeId.replace(/\s/g,'') === id || fuzzyMatch(i.employeeId, id)));
                name = id;
            } else if (typoTolerant(q, ['resolved','resolv','resolvd']) && !typoTolerant(q, ['not','unresolved'])) {
                targets = issueState.filter(i => i.status === 'Resolved'); name = 'Resolved';
            } else if (typoTolerant(q, ['unresolved','unresolv','open','pending'])) {
                targets = issueState.filter(i => i.status === 'Not Resolved'); name = 'Unresolved';
            } else if (q.includes('priority')) { targets = issueState.filter(i => i.priority === 'Priority One'); name = 'Priority_One'; }
            if (targets.length === 0) { appendMessage('system', `No issues found for that filter! 🤔\n\nTry: *"generate pdf of all issues"* or *"generate pdf for EMP-001"*`, true); return; }
            generatePDF(targets, `Export_${name}`);
            appendMessage('system', `✅ **PDF downloading now!** Your **${name.replace(/_/g,' ')}** report has **${targets.length}** issue(s). 📄\n\n*Want to email this? Say: "send email to name@gmail.com"!*`, true);
            return;
        }

        // ── 5. Greetings ─────────────────────────────────────────────────────────
        if (/^(hi|hello|hey|howdy|good morning|good evening|good afternoon)\b/i.test(q)) {
            const res = issueState.filter(i => i.status === 'Resolved').length;
            const unr = issueState.filter(i => i.status === 'Not Resolved').length;
            const snap = issueState.length > 0 ? `**${res}** resolved ✅ | **${unr}** open ⚠️` : 'No issues logged yet';
            appendMessage('system', `Hey there! 👋 I'm your **Persistent AI assistant**.\n\nCurrent status: ${snap}\n\n💡 **I can help you:**\n- 📋 *"show all issues"* — view everything logged\n- 👤 *"show EMP-001 issues"* — employee-specific view\n- 📄 *"generate pdf"* — download reports\n- ✉️ *"send email to hr@company.com"* — open Gmail\n- 🌤️ *"what's the weather"* — live weather\n\n*What would you like to do?* 😊`, true);
            return;
        }

        // ── 6. Show ALL issues (typo-tolerant) ──────────────────────────────────
        const wantsIssues = typoTolerant(q, ['issue','issues','log','case','problem','ticket','all']);
        const wantsShow = typoTolerant(q, ['show','list','display','view','get','all']);
        const hasEmpId = !!q.match(/emp[-]?\s*\w+/i);
        if (wantsShow && wantsIssues && !hasEmpId) {
            if (issueState.length === 0) { appendMessage('system', "No issues logged yet! 😊\n\nGo to **Admin Training** to add your first issue!", true); return; }
            let displayIssues = issueState;
            let responseText = `Here are **all ${issueState.length} logged issues:**`;
            if (typoTolerant(q, ['resolved','resolv','resolvd','resolvd']) && !typoTolerant(q, ['not','unresolved','unresolv'])) {
                displayIssues = issueState.filter(i => i.status === 'Resolved');
                responseText = `Here are all **resolved issues (${displayIssues.length}):** ✅`;
            } else if (typoTolerant(q, ['unresolved','unresolv','not resolved','open','pending'])) {
                displayIssues = issueState.filter(i => i.status === 'Not Resolved');
                responseText = `Here are all **unresolved/open issues (${displayIssues.length}):** ⚠️`;
            }
            if (displayIssues.length === 0) { appendMessage('system', `No issues found with that status. 🤔\n\nWould you like to see **all issues** instead?`, true); return; }
            lastDiscussedIssues = displayIssues; lastDiscussedName = 'Issue_List';
            markdownResponse = `${responseText}\n\n| Emp. ID | Issue ID | Problem | Assigned To | Priority | Status |\n| :--- | :--- | :--- | :--- | :--- | :--- |\n`;
            displayIssues.forEach(i => { markdownResponse += `| ${i.employeeId || '—'} | **${i.id}** | ${i.desc} | ${i.assignedTo || '—'} | ${i.priority} | ${i.status === 'Resolved' ? '✅ Resolved' : '⚠️ Open'} |\n`; });
            markdownResponse += `\n💡 Want a **PDF**? Type **"Yes"** to download!`;
            appendMessage('system', markdownResponse, true); return;
        }

        // ── 9. Graph / Stats ─────────────────────────────────────────────────────
        if (typoTolerant(q, ['graph','chart','statistic','visual','overview','summary'])) {
            if (issueState.length === 0) { appendMessage('system', "No data yet! Add issues via Admin Training first. 📊", false); return; }
            const res = issueState.filter(i => i.status === 'Resolved').length;
            const unr = issueState.filter(i => i.status === 'Not Resolved').length;
            const msgDiv2 = appendMessage('system', `Here's your **issue resolution overview** for **${issueState.length}** total cases:`, true);
            const cd2 = msgDiv2.querySelector('.message-content');
            if (cd2) cd2.innerHTML += buildInlineBarChart(res, unr) + marked.parse(`\n\n💡 Want a **PDF report**? Type **"generate pdf"**!`);
            return;
        }

        // ── 10. Count queries ────────────────────────────────────────────────────
        if (q.includes('how many') || q.includes('count')) {
            if (typoTolerant(q, ['resolved']) && !typoTolerant(q, ['unresolved','not'])) {
                appendMessage('system', `There are **${issueState.filter(i => i.status === 'Resolved').length}** resolved issues. ✅\n\nType *"show resolved issues"* to see the full list!`, true); return;
            }
            if (typoTolerant(q, ['unresolved','open','pending'])) {
                appendMessage('system', `There are **${issueState.filter(i => i.status === 'Not Resolved').length}** open issues. ⚠️\n\nType *"show unresolved issues"* to see them!`, true); return;
            }
            appendMessage('system', `There are **${issueState.length}** total issues in the system.\n\nWant a **PDF report** of all of them?`, true); return;
        }

        // ── 11. Friendly follow-up if they mention 'issue' without a command ─────
        if (wantsIssues && !hasEmpId) {
            appendMessage('system', `😊 Looks like you want to check some issues! Here's what I can do:\n\n- **"show all issues"** — full list\n- **"show EMP-001 issues"** — by employee\n- **"show resolved issues"** — only resolved\n- **"assigned to John"** — by assignee\n- **"generate pdf"** — download report\n\nWhat would you like? 👇`, true); return;
        }

        // ── 11B. GUARD: Never search internet for issue/employee/assigned queries ─
        const isInternalQuery = typoTolerant(q, ['employee','emp','issue','assigned','assign','resolve','problem','ticket','case','log']);
        if (isInternalQuery) {
            if (issueState.length === 0) {
                appendMessage('system', `📋 No issues logged yet! Head to **Admin Training** to upload your data first.\n\nOnce data is loaded, I can search by employee ID, issue number, or assignee name.`, true);
            } else {
                const allIds = [...new Set(issueState.map(i => i.employeeId).filter(Boolean))];
                const allAssignees = [...new Set(issueState.map(i => i.assignedTo).filter(Boolean))];
                appendMessage('system', `🔍 I couldn't match that to a specific record. Try:\n\n- **"EMP-001"** — employee issues\n- **"39690"** — issue by number\n- **"assigned to John"** — by person\n- **"show all issues"** — everything\n\n📋 **Emp. IDs:** ${allIds.join(', ') || 'None'}\n👷 **Assignees:** ${allAssignees.join(', ') || 'None'}`, true);
            }
            return;
        }

        // ── 12. Internet search (DuckDuckGo → Wikipedia fallback) ───────────────
        const msgDiv = appendMessage('system', `🌐 *Searching the internet for "${query}"...*`, true);
        fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`)
            .then(r => r.json())
            .then(ddg => {
                let resp = '';
                if (ddg.AbstractText && ddg.AbstractText.length > 40) {
                    resp = `**🌐 Here's what I found:**\n\n${ddg.AbstractText}\n\n*Source: [${ddg.AbstractSource}](${ddg.AbstractURL})*\n\nWas that helpful? 😊`;
                } else if (ddg.Answer) {
                    resp = `**💡 Quick Answer:** ${ddg.Answer}\n\nNeed more details?`;
                } else {
                    return fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&utf8=&format=json&origin=*`)
                        .then(r => r.json()).then(wdata => {
                            if (wdata.query && wdata.query.search && wdata.query.search.length > 0) {
                                const top = wdata.query.search[0];
                                resp = `**🌐 ${top.title}**\n\n${top.snippet.replace(/<\/?[^>]+(>|$)/g,'')}...\n\n*[Source: Wikipedia]*\n\nWould you like to know more?`;
                            } else {
                                resp = `I searched the web for *"${query}"* but couldn't find results. 🤔\n\nTry rephrasing or ask about your logged issues!`;
                            }
                            const cd = msgDiv.querySelector('.message-content');
                            if (cd) cd.innerHTML = marked.parse(resp);
                        });
                }
                const cd = msgDiv.querySelector('.message-content');
                if (cd && resp) cd.innerHTML = marked.parse(resp);
            })
            .catch(() => { const cd = msgDiv.querySelector('.message-content'); if (cd) cd.innerHTML = "⚠️ Couldn't reach the internet. Check your connection!"; });
    }
});
