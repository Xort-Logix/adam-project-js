(async function () {
    'use strict';

    const DASHBOARD_CONTAINER_ID = 'conversion-bridge-dashboard';
    const INSERTION_POINT = '#location-dashboard-header';

    const HANDOFF_FIELDS = [
        { label: 'Financial', name: 'Financial' },
        { label: 'Intent', name: 'Intent' },
        { label: 'Readiness', name: 'Readiness' },
        { label: 'Suitability', name: 'Suitability' },
        { label: 'Trust', name: 'Trust' }
    ];

    const COLOR_CYCLE = ['#76d67a', '#ffcc00', '#ff4d4d'];

    const CUSTOM_VALUE_NAMES = {
        'enquiries_color': 'Enquiries:',
        'reservations_color': 'Reservations:',
        'qualified_color': 'Qualified Bookings:',
        'no_contact': 'no contact',
        'lost': 'lost',
        'attendance': 'attendance',
        'conversation': 'conversation'
    };

    const DEFAULT_COLORS = {
        enquiries_color: '#76d67a',
        reservations_color: '#76d67a',
        qualified_color: '#76d67a',
        no_contact: '#76d67a',
        lost: '#76d67a',
        attendance: '#76d67a',
        conversation: '#76d67a'
    };

    let state = {
        locationId: null,
        pipelines: [],
        selectedPipelineId: null,
        opportunities: [],
        filteredOpportunities: [],
        qualifiedOpps: [],
        customValues: [],
        customFieldIdMap: {},
        lostReasonsList: [],
        lostReasonsMap: {},
        dateStart: '',
        dateEnd: '',
        handoffFilter: 'qualified',
        rememberPreference: false,
        metrics: {
            campaign: { enquiries: 0, reservations: 0, qualified: 0, nocontact: 0, lost: 0 },
            handOff: [],
            lostDistribution: [],
            consultation: { attendance: 0, conversion: 0, value: 0, baseline: 0 }
        },
        metricOpportunities: {
            enquiries: [],
            reservations: [],
            qualified: [],
            nocontact: [],
            lost: [],
            handoff: {},
            attendance: [],
            won: []
        }
    };

    async function checkforformula404(callback) {
        return new Promise((resolve) => {
            if (typeof init_formula_404 !== 'undefined') {
                callback();
                resolve();
                return;
            }
            const script = document.createElement('script');
            script.id = 'formulaloadedf404';
            script.src = 'https://scripts.jdfunnel.com/script.php?id=webworker_init404formula';
            script.onload = () => { callback(); resolve(); };
            document.head.appendChild(script);
        });
    }

    const API = {
        get: (url) => rest_api_call(url, 'GET'),
        post: (url, data) => rest_api_call(url, 'POST', JSON.stringify(data), { json: true, headers: { Version: '2021-07-28' } }),
        put: (url, data) => rest_api_call(url, 'PUT', JSON.stringify(data), { json: true })
    };

    async function fetchCustomValues() {
        try {
            const response = await API.get(`locations/${state.locationId}/customValues?limit=200`);
            state.customValues = response.customValues || [];
            return state.customValues;
        } catch (error) {
            console.error('Failed to fetch custom values:', error);
            state.customValues = [];
            return [];
        }
    }

    async function fetchLostReasons() {
        try {
            const response = await API.get(`opportunities/lost-reason?locationId=${state.locationId}&limit=100`);
            if (response && response.lostReasons && response.lostReasons.length > 0) {
                state.lostReasonsList = response.lostReasons;
                state.lostReasonsMap = {};
                state.lostReasonsList.forEach(lr => {
                    state.lostReasonsMap[lr._id] = lr.name;
                });
            }
            return state.lostReasonsList;
        } catch (error) {
            console.warn('Could not fetch lost reasons:', error);
            state.lostReasonsList = [];
            state.lostReasonsMap = {};
            return [];
        }
    }

    async function fetchCustomFields() {
        try {
            const response = await API.get(`locations/${state.locationId}/customFields/search?parentId=&skip=0&limit=100&documentType=field&model=all&includeStandards=true`);
            const allFields = response.customFields || [];
            state.customFieldIdMap = {};
            HANDOFF_FIELDS.forEach(field => {
                const cv = allFields.find(cv => cv.name === field.name);
                if (cv) {
                    state.customFieldIdMap[field.name] = cv.id;
                }
            });
            return state.customFieldIdMap;
        } catch (error) {
            console.error('Failed to fetch custom fields:', error);
            return {};
        }
    }

    async function initialize() {
        const route = AppUtils.RouteHelper.getCurrentRoute();
        if (!route.path.includes('/dashboard')) return;

        await checkforformula404(async () => {
            try {
                const location = await AppUtils.Utilities.getCurrentLocation();
                state.locationId = location.id;

                const pipeRes = await API.get(`opportunities/pipelines?locationId=${state.locationId}`);
                state.pipelines = pipeRes.pipelines || [];

                const savedPipelineId = localStorage.getItem('cb_saved_pipeline_id');
                if (state.pipelines.length > 0) {
                    if (savedPipelineId && state.pipelines.find(p => p.id === savedPipelineId)) {
                        state.selectedPipelineId = savedPipelineId;
                    } else {
                        state.selectedPipelineId = state.pipelines[0].id;
                    }
                }

                await Promise.all([
                    fetchCustomValues(),
                    fetchCustomFields(),
                    fetchLostReasons()
                ]);

                await fetchAllOpportunities();
                renderDashboard();
                attachEvents();
            } catch (error) {
                console.error('Initialization error:', error);
            }
        });
    }

    async function fetchAllOpportunities() {
        if (!state.selectedPipelineId) return;

        const pipelineSelect = document.getElementById('cb-pipeline-select');
        if (pipelineSelect) pipelineSelect.disabled = true;

        let allOpps = [];
        let page = 1;
        let searchAfter = [];
        const limit = 100;
        let hasMore = true;

        try {
            while (hasMore && page <= 20) {
                const body = { locationId: state.locationId, limit, page, searchAfter };
                const res = await API.post('opportunities/search', body);
                const opps = res.opportunities || [];
                if (opps.length === 0) break;

                const filteredPage = opps.filter(o => o.pipelineId === state.selectedPipelineId);
                allOpps = allOpps.concat(filteredPage);

                if (opps.length === limit && opps[opps.length - 1].sort) {
                    searchAfter = opps[opps.length - 1].sort;
                    page++;
                } else {
                    hasMore = false;
                }
            }
            state.opportunities = allOpps;
            filterOpportunities();
        } catch (err) {
            console.error('Error fetching opportunities:', err);
        } finally {
            if (pipelineSelect) pipelineSelect.disabled = false;
        }
    }

    function filterOpportunities() {
        let filtered = state.opportunities;

        if (state.dateStart) {
            const start = new Date(state.dateStart).getTime();
            filtered = filtered.filter(o => new Date(o.createdAt || 0).getTime() >= start);
        }
        if (state.dateEnd) {
            const end = new Date(state.dateEnd);
            end.setHours(23, 59, 59, 999);
            filtered = filtered.filter(o => new Date(o.createdAt || 0).getTime() <= end.getTime());
        }

        state.filteredOpportunities = filtered;
        calculateMetrics();
        renderDashboard();
        attachEvents();
    }

    function getCustomFieldValue(opportunity, fieldName) {
        if (!opportunity.customFields) return null;
        const fieldId = state.customFieldIdMap[fieldName];
        if (!fieldId) return null;
        const customField = opportunity.customFields.find(cf => cf.id === fieldId);
        return customField ? customField.fieldValueString : null;
    }

    function getLostReason(opportunity) {
        if (opportunity.lostReasonId && state.lostReasonsMap[opportunity.lostReasonId]) {
            return state.lostReasonsMap[opportunity.lostReasonId];
        }
        return null;
    }

    function isQualified(opp) {
        return opp.contact?.tags?.some(t => t.toLowerCase() === 'qualified');
    }

    function getStageName(opp) {
        const pipeline = state.pipelines.find(p => p.id === opp.pipelineId);
        if (!pipeline) return null;
        const stage = pipeline.stages.find(s => s.id === opp.pipelineStageId);
        return stage ? stage.name : null;
    }

    // ✅ NEW: Helper to convert custom field value to emoji
    function getScoreEmoji(val) {
        if (!val) return '-';
        const lower = val.toLowerCase();
        if (lower.includes('green') || lower.includes('🟢')) return '🟢';
        if (lower.includes('yellow') || lower.includes('🟡')) return '🟡';
        if (lower.includes('red') || lower.includes('🔴')) return '🔴';
        return '-';
    }

    function calculateMetrics() {
        const opps = state.filteredOpportunities;
        const hasTag = (opp, tagName) => opp.contact?.tags?.some(t => t.toLowerCase() === tagName.toLowerCase());

        const enquiries = opps.length;
        const reservations = opps.filter(o => hasTag(o, 'reservation')).length;

        const qualifiedOpps = opps.filter(o => hasTag(o, 'qualified'));
        const qualified = qualifiedOpps.length;

        const noContactOpps = opps.filter(o => {
            const stage = getStageName(o);
            return stage && stage.toLowerCase().includes('no contact');
        });

        const lostOpps = opps.filter(o => {
            const stage = getStageName(o);
            return o.status === 'lost' || (stage && stage.toLowerCase().includes('lost'));
        });

        state.qualifiedOpps = qualifiedOpps;

        state.metrics.campaign = { enquiries, reservations, qualified, nocontact: noContactOpps.length, lost: lostOpps.length };

        state.metricOpportunities.enquiries = opps;
        state.metricOpportunities.reservations = opps.filter(o => hasTag(o, 'reservation'));
        state.metricOpportunities.qualified = qualifiedOpps;
        state.metricOpportunities.nocontact = noContactOpps;
        state.metricOpportunities.lost = lostOpps;

        let handoffOpps = opps;
        if (state.handoffFilter === 'qualified') {
            handoffOpps = qualifiedOpps;
        } else if (state.handoffFilter === 'lost') {
            handoffOpps = lostOpps;
        }

        const handoff = HANDOFF_FIELDS.map(field => {
            let green = 0, yellow = 0, red = 0;
            handoffOpps.forEach(opp => {
                const val = getCustomFieldValue(opp, field.name);
                if (!val) return;
                const lowerVal = val.toLowerCase();
                if (lowerVal.includes('green') || lowerVal.includes('🟢')) green++;
                else if (lowerVal.includes('yellow') || lowerVal.includes('🟡')) yellow++;
                else if (lowerVal.includes('red') || lowerVal.includes('🔴')) red++;
            });
            const totalScored = green + yellow + red;
            let greenPct = 0, yellowPct = 0, redPct = 0;
            if (totalScored > 0) {
                greenPct = Math.round((green / totalScored) * 100);
                yellowPct = Math.round((yellow / totalScored) * 100);
                redPct = Math.round((red / totalScored) * 100);
                const sum = greenPct + yellowPct + redPct;
                if (sum !== 100) {
                    const diff = 100 - sum;
                    if (greenPct >= yellowPct && greenPct >= redPct) greenPct += diff;
                    else if (yellowPct >= greenPct && yellowPct >= redPct) yellowPct += diff;
                    else redPct += diff;
                }
            }
            return { label: field.label, green: greenPct, yellow: yellowPct, red: redPct };
        });
        state.metrics.handOff = handoff;

        const ALLOWED_LOST_REASONS = ['Financial', 'Intent', 'Readiness', 'Suitability', 'Trust'];
        const lostReasonsCount = { 'Financial': 0, 'Intent': 0, 'Readiness': 0, 'Suitability': 0, 'Trust': 0 };
        
        const lostOppsWithReason = lostOpps.filter(opp => {
            const reason = getLostReason(opp);
            return reason && reason.trim() !== '';
        });
        const totalLostWithReason = lostOppsWithReason.length;
        
        lostOpps.forEach(opp => {
            let reason = getLostReason(opp);
            if (reason && reason.trim()) {
                const lowerReason = reason.trim().toLowerCase();
                const matchedAllowed = ALLOWED_LOST_REASONS.find(allowed => lowerReason.includes(allowed.toLowerCase()));
                if (matchedAllowed) {
                    lostReasonsCount[matchedAllowed]++;
                }
            }
        });
        
        let lostDistArray = [];
        for (const [reason, count] of Object.entries(lostReasonsCount)) {
            if (count > 0) {
                lostDistArray.push({ label: reason, count, pct: totalLostWithReason > 0 ? Math.round((count / totalLostWithReason) * 100) : 0 });
            }
        }
        lostDistArray.sort((a, b) => b.count - a.count);
        state.metrics.lostDistribution = lostDistArray;

        const baseline = qualified;
        const attendedOrWonOrNoShow = opps.filter(o => {
            const stage = getStageName(o);
            if (!stage) return false;
            const lowerStage = stage.toLowerCase();
            return lowerStage.includes('attended') || lowerStage.includes('won') || lowerStage.includes('no show');
        });
        const attendedAndWon = opps.filter(o => {
            const stage = getStageName(o);
            if (!stage) return false;
            const lowerStage = stage.toLowerCase();
            return lowerStage.includes('attended') || lowerStage.includes('won');
        });

        const won = opps.filter(o => o.status === 'won');
        const attendanceCount = attendedOrWonOrNoShow.length;
        const conversionCount = attendedAndWon.length;
        const wonCount = won.length;
        const wonValue = won.reduce((sum, o) => sum + (o.monetaryValue || 0), 0);

        const attendance = attendanceCount > 0 ? Math.round((conversionCount / attendanceCount) * 100) : 0;
        const conversion = conversionCount > 0 ? Math.round((wonCount / conversionCount) * 100) : 0;

        state.metrics.consultation = { attendance, conversion, value: wonValue, baseline };
        state.metricOpportunities.attendance = attendedOrWonOrNoShow;
        state.metricOpportunities.won = attendedAndWon;
    }

    function renderDashboard() {
        const existing = document.getElementById(DASHBOARD_CONTAINER_ID);
        if (existing) existing.remove();

        const container = document.createElement('div');
        container.id = DASHBOARD_CONTAINER_ID;
        // ✅ CHANGED: font-family updated to Montserrat
        container.style.cssText = `
            background: linear-gradient(135deg, #f8fafc 0%, #edf2f7 100%);
            padding: 30px;
            margin: 20px;
            font-family: 'Montserrat', sans-serif;
            border-radius: 24px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.06);
        `;

        container.innerHTML = `
            <style>
                /* ✅ CHANGED: Montserrat font import */
                @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap');
                .cb-title { text-align: center; margin-bottom: 30px; }
                .cb-title h1 { display: inline-block; background: white; padding: 14px 50px; font-size: 26px; font-weight: 500; color: #1e293b; border-radius: 60px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03); border: 1px solid rgba(0,0,0,0.03); font-family: 'Montserrat', sans-serif; }
                .cb-filters-bar { background: white; border-radius: 16px; padding: 20px 24px; margin-bottom: 24px; display: flex; gap: 20px; align-items: center; flex-wrap: wrap; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02); border: 1px solid rgba(0,0,0,0.02); }
                .cb-filter-label { font-weight: 600; color: #475569; font-size: 14px; margin-right: 8px; font-family: 'Montserrat', sans-serif; }
                .cb-filter-group { display: flex; align-items: center; flex: 1; min-width: 250px; }
                .cb-filter-select { flex: 1; padding: 10px 14px; border: 2px solid #f1f5f9; border-radius: 12px; font-size: 14px; font-weight: 500; color: #1e293b; background: white; cursor: pointer; font-family: 'Montserrat', sans-serif; }
                .cb-filter-select:hover { border-color: #cbd5e1; }
                .cb-date-range { display: flex; gap: 8px; flex: 1; min-width: 300px; align-items: center; }
                .cb-date-input { flex: 1; padding: 10px 14px; border: 2px solid #f1f5f9; border-radius: 12px; font-size: 14px; color: #1e293b; background: white; font-family: 'Montserrat', sans-serif; }
                .cb-date-input:focus { outline: none; border-color: #76d67a; }
                .cb-grid { display: flex; justify-content: center; gap: 24px; flex-wrap: nowrap; overflow-x: auto; padding-bottom: 10px; }
                .cb-card { background: white; border-radius: 20px; padding: 24px; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.03); border: 1px solid rgba(0,0,0,0.02); flex: 1; min-width: 280px; font-family: 'Montserrat', sans-serif; }
                .cb-section-title { font-size: 15px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.6px; color: #64748b; margin-bottom: 18px; border-bottom: 2px solid #f1f5f9; padding-bottom: 12px; font-family: 'Montserrat', sans-serif; }
                .cb-metric-box { background: #f8fafc; border-radius: 16px; padding: 16px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; border: 1px solid #f1f5f9; }
                .cb-metric-box-clickable { background: #f8fafc; border-radius: 16px; padding: 16px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; cursor: pointer; border: 1px solid #f1f5f9; transition: all 0.2s ease; }
                .cb-metric-box-clickable:hover { background: #f1f5f9; transform: scale(1.01); }
                .cb-metric-label { font-weight: 600; color: #334155; font-size: 15px; font-family: 'Montserrat', sans-serif; }
                .cb-metric-value { font-weight: 700; color: #0f172a; font-size: 17px; font-family: 'Montserrat', sans-serif; }
                .cb-handoff-table { width: 100%; border-collapse: separate; border-spacing: 0 10px; }
                .cb-handoff-row { background: #f8fafc; border-radius: 14px; }
                .cb-handoff-cell { padding: 16px 18px; border-radius: 14px; }
                .cb-handoff-content { display: flex; justify-content: space-between; align-items: center; font-size: 15px; font-family: 'Montserrat', sans-serif; }
                .cb-handoff-label { font-weight: 700; color: #1e293b; font-family: 'Montserrat', sans-serif; }
                .cb-handoff-percentages { display: flex; gap: 16px; }
                .cb-color-picker-btn { background: none; border: none; font-size: 20px; cursor: pointer; padding: 6px 8px; border-radius: 10px; opacity: 0.7; }
                .cb-color-picker-btn:hover { background: rgba(0, 0, 0, 0.05); opacity: 1; transform: scale(1.1); }
                .cb-total-scored { margin-top: 18px; padding-top: 16px; border-top: 2px solid #f1f5f9; font-weight: 700; text-align: center; font-size: 15px; font-family: 'Montserrat', sans-serif; }
                .cb-green-text { color: #2e7d32; font-weight: 600; }
                .cb-yellow-text { color: #b26a00; font-weight: 600; }
                .cb-red-text { color: #c62828; font-weight: 600; }
                .flex-filter > div { display: flex; align-items: center; justify-content: space-between; }
                #cb-handoff-filter { margin-bottom: 34px !important; padding: 10px; width: 200px; }
                .handoff-filter-label { margin-bottom: 34px !important; padding-left: 122px; }
            </style>
            
            <div class="cb-title"><h1>The Conversion Bridge</h1></div>

            <div class="cb-filters-bar">
                <div class="cb-filter-group">
                    <span class="cb-filter-label">Pipeline:</span>
                    <select id="cb-pipeline-select" class="cb-filter-select">
                        ${state.pipelines.map(p => `<option value="${p.id}" ${p.id === state.selectedPipelineId ? 'selected' : ''}>${p.name}</option>`).join('')}
                    </select>
                </div>

                <div class="cb-date-range">
                    <span class="cb-filter-label">Date:</span>
                    <input type="date" id="cb-date-start" class="cb-date-input" value="${state.dateStart}">
                    <input type="date" id="cb-date-end" class="cb-date-input" value="${state.dateEnd}">
                </div>
                
                <div class="cb-filter-group" style="margin-left:auto; flex: none;">
                    <label style="display:flex; align-items:center; cursor:pointer; font-size:14px; font-family:'Montserrat', sans-serif;">
                        <input type="checkbox" id="cb-remember-pipeline" ${localStorage.getItem('cb_saved_pipeline_id') ? 'checked' : ''} style="margin-right:8px;">
                        Remember my preference
                    </label>
                </div>
            </div>

            <div class="cb-grid">
                <!-- Widget 1: Campaign -->
                <div>
                    <div class="cb-card">
                        <div class="cb-section-title">📣 Campaign</div>
                        ${renderClickableBoxWithPicker('Enquiries', state.metrics.campaign.enquiries, 'enquiries_color', 'enquiries')}
                        ${renderClickableBoxWithPicker('No Contact', state.metrics.campaign.nocontact, 'no_contact', 'nocontact')}
                        ${renderClickableBoxWithPicker('Lost', state.metrics.campaign.lost, 'lost', 'lost')}
                        ${renderClickableBoxWithPicker('Reservations', state.metrics.campaign.reservations, 'reservations_color', 'reservations')}
                        ${renderClickableBoxWithPicker('Qualified Bookings', state.metrics.campaign.qualified, 'qualified_color', 'qualified')}
                    </div>
                </div>

                <!-- Widget 2: Hand Off -->
                <div>
                    <div class="cb-card flex-filter">
                        <div>
                            <div class="cb-section-title">🤝 Hand Off</div>
                            <div class="cb-filter-group">
                                <span class="cb-filter-label handoff-filter-label">Filter:</span>
                                <select id="cb-handoff-filter" class="cb-filter-select">
                                    <option value="qualified" ${state.handoffFilter === 'qualified' ? 'selected' : ''}>Qualified</option>
                                    <option value="lost" ${state.handoffFilter === 'lost' ? 'selected' : ''}>Lost</option>
                                </select>
                            </div>
                        </div>
                        ${state.handoffFilter === 'qualified' ? `
                            <table class="cb-handoff-table">
                                ${state.metrics.handOff.map(h => {
            const total = h.green + h.yellow + h.red;
            let green = h.green, yellow = h.yellow, red = h.red;
            if (total !== 100 && total > 0) {
                const diff = 100 - total;
                if (green >= yellow && green >= red) green += diff;
                else if (yellow >= green && yellow >= red) yellow += diff;
                else red += diff;
            }
            const max = Math.max(green, yellow, red);
            let bgColor = '#f8fafc';
            if (total > 0) {
                if (max === green) bgColor = 'rgba(118, 214, 122, 0.12)';
                else if (max === yellow) bgColor = 'rgba(255, 204, 0, 0.12)';
                else if (max === red) bgColor = 'rgba(255, 77, 77, 0.12)';
            }
            return `<tr class="cb-handoff-row"><td class="cb-handoff-cell" style="background: ${bgColor};"><div class="cb-handoff-content"><span class="cb-handoff-label">${h.label}:</span><div class="cb-handoff-percentages"><span class="cb-green-text">🟢 ${green}%</span> <span class="cb-yellow-text">🟡 ${yellow}%</span> <span class="cb-red-text">🔴 ${red}%</span></div></div></td></tr>`;
        }).join('')}
                            </table>
                            <div class="cb-total-scored">Total scored: ${state.metrics.handOff.some(h => h.green > 0 || h.yellow > 0 || h.red > 0) ? state.metrics.consultation.baseline : 0}</div>
                        ` : `
                            <div style="display: flex;flex-direction: column;">
                                <h3 style="font-size:16px; color:#1e293b; margin-bottom:16px; font-family:'Montserrat', sans-serif;">Lost Reasons Distribution</h3>
                                <div style="display:flex; flex-direction:column; gap:12px;">
                                    ${state.metrics.lostDistribution.length > 0 ? state.metrics.lostDistribution.map(d => `
                                        <div style="display:flex; align-items:center;">
                                            <span style="width:120px; font-size:14px; font-weight:500; font-family:'Montserrat', sans-serif;">${d.label}</span>
                                            <div style="flex:1; background:#f1f5f9; height:10px; border-radius:6px; margin:0 12px; overflow:hidden;">
                                                <div style="width:${d.pct}%; background:#ff4d4d; height:100%; border-radius:6px;"></div>
                                            </div>
                                            <span style="font-size:14px; font-weight:600; width:70px; text-align:right; font-family:'Montserrat', sans-serif;">${d.count} (${d.pct}%)</span>
                                        </div>
                                    `).join('') : '<div style="color:#64748b; text-align:center; padding:20px; font-family:\'Montserrat\', sans-serif;">No lost reason data found.</div>'}
                                </div>
                            </div>
                        `}
                    </div>
                </div>

                <!-- Widget 3: Consultation - ALWAYS VISIBLE (dono filters mein) -->
                <div>
                    <div class="cb-card">
                        <div class="cb-section-title">📋 Consultation</div>
                        ${renderClickableBoxWithPicker('Attendance', `${state.metrics.consultation.attendance}%`, 'attendance', 'attendance')}
                        ${renderClickableBoxWithPicker('Conversion', `${state.metrics.consultation.conversion}%`, 'conversation', 'won')}
                        <div class="cb-metric-box">
                            <span class="cb-metric-label">Value</span>
                            <span class="cb-metric-value">£${state.metrics.consultation.value.toLocaleString()}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const header = document.querySelector(INSERTION_POINT);
        if (header) header.insertAdjacentElement('afterend', container);
    }

    function renderClickableBoxWithPicker(label, value, cvKey, modalType) {
        const storedColor = getStoredColor(cvKey);
        let bgColor = storedColor;

        if (cvKey === 'attendance' || cvKey === 'conversation') {
            if (storedColor === DEFAULT_COLORS[cvKey]) {
                bgColor = getPercentColor(value);
            }
        }

        const rgbaColor = hexToRgba(bgColor, 0.12);
        return `
            <div class="cb-metric-box-clickable" data-modal-type="${modalType}" style="background: ${rgbaColor};">
                <span class="cb-metric-label">${label}</span>
                <div style="display: flex; align-items: center;">
                    <span class="cb-metric-value">${value}</span>
                    <button class="cb-color-picker-btn" data-target="${cvKey}" data-current-color="${bgColor}" style="margin-left: 10px;">🎨</button>
                </div>
            </div>
        `;
    }

    function hexToRgba(hex, alpha) {
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function getStoredColor(key, fallback = DEFAULT_COLORS[key] || '#76d67a') {
        const customName = CUSTOM_VALUE_NAMES[key];
        if (!customName) return fallback;
        const cv = state.customValues.find(v => v.name && v.name.trim() === customName);
        if (cv && cv.value) return cv.value;
        return fallback;
    }

    function getPercentColor(val) {
        const num = parseInt(String(val).replace('%', ''), 10);
        if (num >= 80) return '#76d67a';
        if (num >= 50) return '#ffcc00';
        return '#ff4d4d';
    }

    async function saveColorToCustomValue(key, colorHex) {
        const customName = CUSTOM_VALUE_NAMES[key];
        if (!customName) return;

        try {
            let cv = state.customValues.find(v => v.name && v.name.trim() === customName);
            if (cv) {
                const payload = {
                    name: cv.name,
                    value: colorHex,
                    parentId: cv.parentId || null
                };
                await API.put(`locations/${state.locationId}/customValues/${cv.id}`, payload);
                cv.value = colorHex;
            }
        } catch (err) {
            console.error('Failed to save color:', err);
        }
    }

    function attachEvents() {
        const pipelineSelect = document.getElementById('cb-pipeline-select');
        if (pipelineSelect) {
            pipelineSelect.addEventListener('change', (e) => {
                state.selectedPipelineId = e.target.value;
                const rememberPipeline = document.getElementById('cb-remember-pipeline');
                if (rememberPipeline && rememberPipeline.checked) {
                    localStorage.setItem('cb_saved_pipeline_id', state.selectedPipelineId);
                }
                fetchAllOpportunities();
            });
        }

        const rememberPipelineEl = document.getElementById('cb-remember-pipeline');
        if (rememberPipelineEl) {
            rememberPipelineEl.addEventListener('change', (e) => {
                if (e.target.checked) {
                    localStorage.setItem('cb_saved_pipeline_id', state.selectedPipelineId);
                } else {
                    localStorage.removeItem('cb_saved_pipeline_id');
                }
            });
        }

        const dateStartEl = document.getElementById('cb-date-start');
        const dateEndEl = document.getElementById('cb-date-end');
        if (dateStartEl) dateStartEl.addEventListener('change', (e) => { state.dateStart = e.target.value; filterOpportunities(); });
        if (dateEndEl) dateEndEl.addEventListener('change', (e) => { state.dateEnd = e.target.value; filterOpportunities(); });

        const handoffFilter = document.getElementById('cb-handoff-filter');
        if (handoffFilter) {
            handoffFilter.addEventListener('change', (e) => {
                state.handoffFilter = e.target.value;
                calculateMetrics();
                renderDashboard();
                attachEvents();
            });
        }

        document.querySelectorAll('.cb-color-picker-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const targetKey = btn.getAttribute('data-target');
                const currentColor = btn.getAttribute('data-current-color') || '#76d67a';
                showColorPicker(btn, targetKey, currentColor);
            });
        });

        document.querySelectorAll('.cb-metric-box-clickable').forEach(box => {
            box.addEventListener('click', (e) => {
                if (e.target.classList.contains('cb-color-picker-btn')) return;
                const modalType = box.getAttribute('data-modal-type');
                let opps = [], title = '';
                switch (modalType) {
                    case 'enquiries': opps = state.metricOpportunities.enquiries; title = 'All Enquiries'; break;
                    case 'reservations': opps = state.metricOpportunities.reservations; title = 'Reservations'; break;
                    case 'qualified': opps = state.metricOpportunities.qualified; title = 'Qualified Bookings'; break;
                    case 'nocontact': opps = state.metricOpportunities.nocontact; title = 'No Contact'; break;
                    case 'lost': opps = state.metricOpportunities.lost; title = 'Lost'; break;
                    case 'attendance': opps = state.metricOpportunities.attendance; title = 'Attendance (Attended + Won + No Show)'; break;
                    case 'won': opps = state.metricOpportunities.won; title = 'Conversion (Attended + Won)'; break;
                    default: return;
                }
                showOpportunityModal(title, opps);
            });
        });
    }

    function showColorPicker(anchorElement, targetKey, currentColor) {
        const oldPicker = document.getElementById('cb-color-picker');
        if (oldPicker) oldPicker.remove();

        const rect = anchorElement.getBoundingClientRect();
        const picker = document.createElement('div');
        picker.id = 'cb-color-picker';
        picker.style.cssText = `
            position: absolute;
            top: ${rect.bottom + window.scrollY}px;
            left: ${rect.left + window.scrollX}px;
            background: white;
            border-radius: 16px;
            padding: 12px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.15);
            display: flex;
            gap: 12px;
            z-index: 10001;
            border: 1px solid #f1f5f9;
        `;

        COLOR_CYCLE.forEach(color => {
            const swatch = document.createElement('div');
            swatch.style.cssText = `
                width: 36px;
                height: 36px;
                background: ${color};
                border-radius: 12px;
                cursor: pointer;
                border: 3px solid ${color === currentColor ? '#1e293b' : 'transparent'};
                transition: all 0.2s ease;
            `;
            swatch.addEventListener('click', async () => {
                const box = anchorElement.closest('.cb-metric-box-clickable');
                if (box) box.style.backgroundColor = hexToRgba(color, 0.12);
                await saveColorToCustomValue(targetKey, color);
                anchorElement.setAttribute('data-current-color', color);
                picker.remove();
            });
            picker.appendChild(swatch);
        });

        document.body.appendChild(picker);

        setTimeout(() => {
            const closeHandler = (e) => {
                if (!picker.contains(e.target) && e.target !== anchorElement) {
                    picker.remove();
                    document.removeEventListener('click', closeHandler);
                }
            };
            document.addEventListener('click', closeHandler);
        }, 0);
    }

    // ✅ UPDATED: showOpportunityModal with new columns
    function showOpportunityModal(title, opportunities) {
        const oldModal = document.getElementById('cb-modal');
        if (oldModal) oldModal.remove();

        const modal = document.createElement('div');
        modal.id = 'cb-modal';
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.4); backdrop-filter: blur(8px);
            display: flex; align-items: center; justify-content: center; z-index: 10000;
        `;

        const content = document.createElement('div');
        content.style.cssText = `
            background: white; border-radius: 28px; max-width: 1200px; width: 95%;
            max-height: 85vh; display: flex; flex-direction: column;
            padding: 28px; box-shadow: 0 30px 70px rgba(0,0,0,0.2);
            font-family: 'Montserrat', sans-serif;
        `;

        content.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
                <h2 style="margin: 0; font-size: 22px; font-weight: 600; font-family: 'Montserrat', sans-serif;">${title}</h2>
                <button id="cb-modal-close" style="border: none; background: #f1f5f9; width: 40px; height: 40px; border-radius: 50%; font-size: 18px; cursor: pointer;">✕</button>
            </div>
            <div id="cb-modal-table-container" style="overflow: auto; flex: 1; border-radius: 16px; border: 1px solid #f1f5f9;"></div>
            <div id="cb-modal-pagination" style="display: flex; justify-content: center; gap: 20px; margin-top: 24px;"></div>
        `;

        modal.appendChild(content);
        document.body.appendChild(modal);

        document.getElementById('cb-modal-close').onclick = () => modal.remove();

        const pageSize = 20;
        let currentPage = 1;
        const totalPages = Math.ceil(opportunities.length / pageSize) || 1;

        function renderPage(page) {
            const start = (page - 1) * pageSize;
            const end = Math.min(start + pageSize, opportunities.length);
            const pageOpps = opportunities.slice(start, end);

            // ✅ UPDATED: New column headers
            let tableHtml = `<table style="width:100%; border-collapse:collapse; font-size:14px; font-family:'Montserrat', sans-serif;">
                <thead><tr style="background:#f8fafc; border-bottom:2px solid #f1f5f9;">
                    <th style="padding:16px; text-align:left; font-family:'Montserrat', sans-serif;">Lead Type</th>
                    <th style="padding:16px; text-align:left; font-family:'Montserrat', sans-serif;">Stage</th>
                    <th style="padding:16px; text-align:left; font-family:'Montserrat', sans-serif;">Qualified</th>
                    <th style="padding:16px; text-align:left; font-family:'Montserrat', sans-serif;">Value</th>
                    <th style="padding:16px; text-align:left; font-family:'Montserrat', sans-serif;">F.I.R.S.T. Scoring</th>
                    <th style="padding:16px; text-align:left; font-family:'Montserrat', sans-serif;">Lost Reason</th>
                </tr></thead><tbody>`;

            // ✅ UPDATED: New column row data
            pageOpps.forEach(opp => {
                const hasTag = (o, tagName) => o.contact?.tags?.some(t => t.toLowerCase() === tagName.toLowerCase());

                // Lead Type: reservation tag → Reservation, else Enquiry
                const leadType = hasTag(opp, 'reservation') ? 'Reservation' : 'Enquiry';

                // Stage name
                const stage = getStageName(opp) || 'Unknown';

                // Qualified: qualified tag → Yes, else No
                const qualified = isQualified(opp) ? 'Yes' : 'No';

                // Value: monetary value or N/A
                const value = opp.monetaryValue ? `£${opp.monetaryValue.toLocaleString()}` : 'N/A';

                // F.I.R.S.T. Scoring: emoji per field horizontally
                const fEmoji = getScoreEmoji(getCustomFieldValue(opp, 'Financial'));
                const iEmoji = getScoreEmoji(getCustomFieldValue(opp, 'Intent'));
                const rEmoji = getScoreEmoji(getCustomFieldValue(opp, 'Readiness'));
                const sEmoji = getScoreEmoji(getCustomFieldValue(opp, 'Suitability'));
                const tEmoji = getScoreEmoji(getCustomFieldValue(opp, 'Trust'));
                const firstScoring = `F:${fEmoji} I:${iEmoji} R:${rEmoji} S:${sEmoji} T:${tEmoji}`;

                // Lost Reason or N/A
                const lostReason = getLostReason(opp) || 'N/A';

                tableHtml += `<tr style="border-bottom:1px solid #f1f5f9;">
                    <td style="padding:14px 16px; font-family:'Montserrat', sans-serif;">${leadType}</td>
                    <td style="padding:14px 16px; font-family:'Montserrat', sans-serif;">${stage}</td>
                    <td style="padding:14px 16px; font-family:'Montserrat', sans-serif; font-weight:600; color:${qualified === 'Yes' ? '#2e7d32' : '#c62828'};">${qualified}</td>
                    <td style="padding:14px 16px; font-family:'Montserrat', sans-serif; font-weight:600;">${value}</td>
                    <td style="padding:14px 16px; font-family:'Montserrat', sans-serif; letter-spacing:2px;">${firstScoring}</td>
                    <td style="padding:14px 16px; font-family:'Montserrat', sans-serif; color:#475569;">${lostReason}</td>
                </tr>`;
            });

            tableHtml += `</tbody></table>`;
            document.getElementById('cb-modal-table-container').innerHTML = tableHtml;

            document.getElementById('cb-modal-pagination').innerHTML = `
                <button id="cb-prev" style="padding:10px 20px; background:#f8fafc; border:1px solid #f1f5f9; border-radius:12px; cursor:pointer; font-weight:600; font-family:'Montserrat', sans-serif;">← Previous</button>
                <span style="padding:8px 16px; font-weight:600; font-family:'Montserrat', sans-serif;">Page ${page} of ${totalPages}</span>
                <button id="cb-next" style="padding:10px 20px; background:#f8fafc; border:1px solid #f1f5f9; border-radius:12px; cursor:pointer; font-weight:600; font-family:'Montserrat', sans-serif;">Next →</button>
            `;

            const prevBtn = document.getElementById('cb-prev');
            const nextBtn = document.getElementById('cb-next');
            if (prevBtn) prevBtn.addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderPage(currentPage); } });
            if (nextBtn) nextBtn.addEventListener('click', () => { if (currentPage < totalPages) { currentPage++; renderPage(currentPage); } });
        }

        renderPage(1);
    }

    function initWatcher() {
        const checkRoute = () => {
            const route = AppUtils.RouteHelper.getCurrentRoute();
            if (route.path.includes('/dashboard') && !document.getElementById(DASHBOARD_CONTAINER_ID)) initialize();
        };
        window.addEventListener('routeChangeEvent', checkRoute);
        checkRoute();
    }

    initWatcher();
})();