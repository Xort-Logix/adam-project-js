function checkforformula404() {
    return new Promise((resolve) => {
        const formula404 = document.createElement('script');
        formula404.id = 'formulaloadedf404';
        formula404.src = "https://scripts.jdfunnel.com/script.php?id=webworker_init404formula";
        formula404.onload = function () {
            resolve();
        };
        if (typeof init_formula_404 === 'undefined') {
            document.head.append(formula404);
        } else {
            resolve();
        }
    })
}

function getLocationId() {
    const match = location.href.match(/location\/([^/]+)/);
    return match?.[1] || "";
}

function run(genFun) {
    return new Promise((resolve, reject) => {
        const iterator = genFun();

        function step(nextFn, arg) {
            let result;
            try {
                result = nextFn.call(iterator, arg);
            } catch (err) {
                return reject(err);
            }

            if (result.done) return resolve(result);

            Promise.resolve(result.value).then(data => step(iterator.next, data)).catch(err => step(iterator.throw, err));
        }

        step(iterator.next);
    })
}


function take(generator, n) {
    const result = [];
    for (let i = 0; i < n; i++) {
        const {value, done} = generator.next();
        if (done) break;
        result.push(value);
    }
    return result;
}

async function browserFile() {
    try {
        let [file] = await showOpenFilePicker({type: {accept: "application/csv"}, multiple: false});
        file = await file.getFile();
        return file;
    } catch (err) {
        throw err;
    }
}

const csvColumnMapping = {
    "Record ID": "recordId",
    "Deal Name": "dealName",
    "Deal Stage": "dealStage",
    "Close Date": "closeDate",
    "Deal owner": "dealOwner",
    "Amount": "amount",
    "Associated Call": "associatedCall",
    "Associated Note": "associatedNote",
    "Associated Meeting": "associatedMeeting",
    "Associated Task": "associatedTask",
    "Pipeline": "pipeline",
    "Deal Tags": "dealTags",
    "Associated Contact": "associatedContact",
    "Associated Call IDs": "associatedCallIDs",
    "Associated Note IDs": "associatedNoteIDs",
    "Associated Meeting IDs": "associatedMeetingIDs",
    "Associated Task IDs": "associatedTaskIDs",
    "Associated Contact IDs": "associatedContactIDs",
}

async function convertCsvToJson(csvFile, columnMapping = csvColumnMapping) {
    try {
        if (!(csvFile instanceof File)) throw new Error("CSV File not supported");
        const text = await csvFile.text();
        let [columns, ...rows] = text.split('\n');
        columns = columns.replaceAll('"', "").split(",").map(column => columnMapping[column.trim()] || column);
        rows = rows.filter(Boolean).map(row => row.split('",').map(x => x.replaceAll('"', '')));

        return rows.reduce((acc, row) => [...acc, row.reduce((a, c, i) => ({...a, [columns[i]]: c}), {})], [])
    } catch (err) {
        throw err;
    }
}

function serializeJson(json) {
    return json.map((row) => {
        const contacts = row.associatedContact?.split(";").flatMap(contact => {
            const [name, email] = contact.split(" (");
            if (!name && !email) return [];
            return {
                name: name?.trim(),
                email: email?.replace(")", "").trim()
            };
        }) || [];

        return {
            ...row,
            notes: row.associatedNote?.replace(/[0-9]+(;?)/g, '')
                .split(";")
                .map(n => n.trim())
                .filter(Boolean) || [],
            tasks: row.associatedTask?.split(";").map(t => t.trim()).filter(Boolean) || [],
            tags: row.dealTags?.split(";").map(t => t.trim()).filter(Boolean) || [],
            contacts: contacts.sort((a, b) => !!b.email - !!a.email),
            pipeline: row.pipeline?.includes("Ensol EMS")
                ? "Ensol EMS - Energy Management"
                : row.pipeline
        };
    });
}

function filterJsonBasedOnContact(json) {
    return json.filter((row) => row.contacts && row.contacts.length && row.contacts[0].email && row.pipeline);
}

function getMissingContact(json) {
    return json.filter((row) => !(row.contacts && row.contacts.length && row.contacts[0].email) || !row.pipeline);
}

async function getContactByEmail(email = "", locationId = LOCATION_ID) {
    if (!email || !locationId) throw new Error("email | location is missing");
    const {contacts} = await rest_api_call("contacts/search/2", "POST", {
        "filters": [],
        "locationId": locationId,
        "page": 1,
        "pageLimit": 20,
        "sort": [],
        "query": email
    }, {json: true});
    return contacts[0];
}

async function createContact(details, locationId = LOCATION_ID) {
    if (isMissing(details, ['email', "name"])) throw new Error("unable to create contact, reason: missing details");
    const {contact} = await rest_api_call("contacts/", "POST", {
        locationId,
        name: details.name,
        email: details.email
    }, {json: true});
    return contact;
}

async function upsertContact(details) {
    try {
        let contact = await getContactByEmail(details.email);
        if (contact) {
            return contact;
        }
        contact = await createContact(details);
        return contact;
    } catch (err) {
        throw err;
    }
}

function isMissing(obj, keys = []) {
    return keys.some(key => !obj?.[key]);
}

/*

 "pipelineId": details.pipelineId,
        "locationId": details.locationId,
        "contactId": details.contactId,
        "name": details.name,
        "followers": [],
        "pipelineStageId": "8cedd62d-cef3-4117-9d9b-c70d065212eb",
        "isRemoveAllFollowers": true,
        "followersActionType": "add",
        "status": "open",


* */

function getTomorrowAt8AM() {
    const now = new Date();

    const tomorrowAt8 = new Date(Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + 2,
        8, 0, 0
    ));

    return tomorrowAt8.toISOString().replace('.000', '');
}


async function createTasks(contactId, taskDescriptions = []) {
    if (taskDescriptions.length === 0) return [contactId];

    if (!Array.isArray(taskDescriptions)) taskDescriptions = [taskDescriptions];

    await Promise.allSettled(taskDescriptions.map(taskDescription => rest_api_call(`contacts/${contactId}/tasks`, "POST", {
        title: "task",
        body: taskDescription,
        completed: false,
        dueDate: getTomorrowAt8AM()
    }, {json: true})));

    return ["task created successfully. contact: " + contactId];
}

async function createNotes(contactId, notes = []) {
    if (notes.length === 0) return [contactId];
    if (!Array.isArray(notes)) {
        notes = [notes];
    }
    await Promise.allSettled(notes.map(note => rest_api_call(`contacts/${contactId}/notes`, "POST", {
        "body": note
    }, {json: true})))

    return ["Notes created successfully. contact: " + contactId];
}

async function addTags(contactId, tags = []) {
    if (tags.length === 0) return [contactId];

    await rest_api_call(`contacts/${contactId}/tags`, "POST", {
        tags
    }, {json: true})
    return ["tags added successfully. contact: " + contactId];
}


async function getPipelines(locationId = LOCATION_ID) {
    const {pipelines} = await rest_api_call("opportunities/pipelines?locationId=" + locationId, "GET");
    return pipelines;
}

function getPipelineDetails(pipelines = [], name, stageName = "") {
    const pipeline = pipelines.find((pipeline) => pipeline.name.toLowerCase().includes(name.toLowerCase()));
    if (pipeline) {
        const stage = pipeline.stages.find(stage => stage.name.toLowerCase().includes(stageName.toLowerCase()));
        return {pipelineId: pipeline.id, pipelineStageId: stage?.id || pipeline.stages[0]?.id};
    } else {
        throw new Error(`unable to find pipeline, name: [${name}] | stages: [${stageName}]`);
    }
}


async function handleContactUpdate(contactId, details = {}) {
    let notes = await createNotes(contactId, details.notes);
    let tasks = await createTasks(contactId, details.tasks);
    let tags = await addTags(contactId, details.tags);
    return {
        notes, tasks, tags
    }
}


async function upsertOpportunity(details, locationId = LOCATION_ID) {
    if (isMissing(details, ["name", "contactId", "pipelineId", "pipelineStageId"])) throw new Error("Missing details");
    return (await rest_api_call("opportunities/upsert", "POST", {
        locationId,
        "isRemoveAllFollowers": true,
        "followersActionType": "add",
        "status": "open",
        ...details
    }, {json: true}))
}

async function initProcess(chunk) {
    let notesError;
    let update;

    const contact = await upsertContact(chunk.contacts[0]);
    // const contact = yield getContactByEmail(chunk.contacts[0].email);
    const pipelineDetails = getPipelineDetails(pipelines, chunk.pipeline, chunk.dealStage);
    const opportunity = await upsertOpportunity({
        "name": chunk.dealName,
        "contactId": contact.id,
        monetaryValue: +(chunk.amount || 0),
        ...pipelineDetails
    });
    try {
        update = await handleContactUpdate(contact.id, chunk);
    } catch (err) {
        notesError = {
            chunk,
            message: err,
            contactId: contact.id,
        }
    }
    return {
        contact: contact,
        pipelineDetails: pipelineDetails,
        opportunity: opportunity,
        update: update,
        notesError
    }
}

const LOCATION_ID = getLocationId();

if (LOCATION_ID === "") {
    throw Error("No location ID found.");
}

await checkforformula404();

const file = await browserFile();
const json = await convertCsvToJson(file);
let sData = serializeJson(json);
const data = filterJsonBasedOnContact(sData);
const pipelines = await getPipelines();


/*

const chunks = _.chunk(data, 50);
let errors = {};
let finalResults = [];
for (const chunk of chunks) {
    const promises = chunk.map(initProcess);
    const result = await Promise.allSettled(promises);
    console.log({result, wait: "15s"});
    finalResults.push({result, chunk});
    await new Promise(r => setTimeout(r, 15_000));
}

let index = 0;
function processNext(n){
    const slice = data.slice(index, n + index);
    index += n;
    return Promise.allSettled(slice.map(initProcess));
}

*/

function* generateProcessor() {
    for (let i = 0; i < data.length; i++) {
        yield initProcess(data[i]);
    }
}

const start = generateProcessor();
//  process first 35
let process35 = take(start, 35);
await Promise.allSettled(process35);



async function startFinalMigration() {
    const LOCATION_ID = "GlW7ylz5mVl3EKunegJb";
    
    console.log("📂 CSV File select karein...");
    let [fileHandle] = await showOpenFilePicker({type: {accept: "application/csv"}});
    let file = await fileHandle.getFile();
    let text = await file.text();

    // 1. CSV Parsing (Quotes aur commas handle karte hue)
    const rows = text.split('\n').filter(r => r.trim());
    const headers = rows[0].split(',').map(h => h.replace(/"/g, '').trim());
    const data = rows.slice(1).map(row => {
        const values = row.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || [];
        let obj = {};
        headers.forEach((h, i) => { 
            let val = values[i] ? values[i].replace(/"/g, '').trim() : "";
            obj[h] = val;
        });
        return obj;
    });

    async function processRecord(record) {
        try {
            // Email nikalna
            let emailMatch = (record["Associated Contact"] || "").match(/\(([^)]+)\)/);
            let email = emailMatch ? emailMatch[1] : null;
            if (!email) return;

            // WON/LOST Logic
            let finalStatus = "open";
            if (String(record["Is Closed Won"]).toLowerCase() === 'true') finalStatus = "won";
            else if (String(record["Is closed lost"]).toLowerCase() === 'true') finalStatus = "lost";

            // STEP A: SEARCH OPPORTUNITY (Exactly as you provided)
            let oppSearchRes = await rest_api_call(
                'opportunities/search',
                'POST',
                JSON.stringify({
                    locationId: LOCATION_ID,
                    query: email,      // Email se search kar rahe hain
                    limit: 10,
                    page: 1,
                    searchAfter: []
                }),
                {
                    json: true,
                    headers: { Version: "2021-07-28" }
                }
            );

            let opp = oppSearchRes.opportunities?.[0];

            if (opp) {
                // STEP B: UPDATE OPPORTUNITY (Aapka exact PUT syntax)
                await rest_api_call(
                    `opportunities/${opp.id}`,
                    'PUT',
                    JSON.stringify({
                        pipelineId: opp.pipelineId,
                        pipelineStageId: opp.pipelineStageId,
                        status: finalStatus
                    }),
                    {
                        json: true,
                        headers: { Version: "2021-07-28" }
                    }
                );

                // STEP C: UPDATE CONTACT (Company Name fix)
                if (opp.contactId) {
                    await rest_api_call(
                        `contacts/${opp.contactId}`,
                        'PUT',
                        JSON.stringify({
                            companyName: record["Associated Company (Primary)"] || ""
                        }),
                        {
                            json: true,
                            headers: { Version: "2021-07-28" }
                        }
                    );
                }

                console.log(`%c ✅ Processed: ${email} | Status: ${finalStatus.toUpperCase()}`, "color: #00ff00; font-weight: bold;");
            } else {
                console.warn(`⚠️ Opportunity nahi mili for: ${email}`);
            }
        } catch (e) {
            console.error(`❌ Error for ${record["Associated Contact"]}:`, e.message);
        }
    }

    // 2. Execution (3-4 minutes complete ho jayega)
    console.log(`🚀 Migration Shuru: ${data.length} records...`);
    for (let i = 0; i < data.length; i += 5) {
        let chunk = data.slice(i, i + 5);
        await Promise.allSettled(chunk.map(processRecord));
        // GHL API limit se bachne ke liye thoda wait
        await new Promise(r => setTimeout(r, 2000)); 
    }

    console.log("%c 🎉 MISSION COMPLETED! Sab update ho gaya.", "color: yellow; font-size: 20px; font-weight: bold;");
}

await startFinalMigration();























// add owner
async function startFullMigration() {
    const LOCATION_ID = "GlW7ylz5mVl3EKunegJb";
    
    // 1. User Mapping (Aapki list ke mutabiq)
    const userMap = {
        "Arthur Freidman": "XRPak86Wr17msiUl7gYK",
        "Edward Gordon": "KhGn20NFTLOzOUIMeFbc",
        "Michael Friedman": "H4vH7nvQOLD797JLbxi4",
        "Dev Presman": "5SgQ9jGm20gLRIlFk2pT",
        "Dima Rakitski": "WOXS5lAjAYH7IUiqA2sL",
        "Igor Presman": "8J8q126jwl79eSaleXFu",
        "Stefan Presman": "ilzc0iHFWjYg9EBaRhiu",
        "Demo Demo": "vviTvqvoXGY9hZIs0UME",
        "demo 2 demo 2": "NyBqAMRIx8LTOeOJ6eQg"
    };

    console.log("📂 CSV File select karein...");
    let [fileHandle] = await showOpenFilePicker({type: {accept: "application/csv"}});
    let file = await fileHandle.getFile();
    let text = await file.text();

    // 2. CSV Parsing
    const rows = text.split('\n').filter(r => r.trim());
    const headers = rows[0].split(',').map(h => h.replace(/"/g, '').trim());
    const data = rows.slice(1).map(row => {
        const values = row.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || [];
        let obj = {};
        headers.forEach((h, i) => { 
            let val = values[i] ? values[i].replace(/"/g, '').trim() : "";
            obj[h] = val;
        });
        return obj;
    });

    async function processRecord(record) {
        try {
            let emailMatch = (record["Associated Contact"] || "").match(/\(([^)]+)\)/);
            let email = emailMatch ? emailMatch[1] : null;
            if (!email) return;

            let finalStatus = "open";
            if (String(record["Is Closed Won"]).toLowerCase() === 'true') finalStatus = "won";
            else if (String(record["Is closed lost"]).toLowerCase() === 'true') finalStatus = "lost";

            // Deal Owner matching
            let ownerName = record["Deal owner"] || "";
            let userId = userMap[ownerName] || null;

            // STEP A: SEARCH OPPORTUNITY
            let oppSearchRes = await rest_api_call('opportunities/search', 'POST', JSON.stringify({
                locationId: LOCATION_ID,
                query: email,
                limit: 5,
                page: 1,
                searchAfter: []
            }), { json: true, headers: { Version: "2021-07-28" } });

            let opp = oppSearchRes.opportunities?.[0];

            if (opp) {
                // STEP B: UPDATE OPPORTUNITY (Status + Assigned User)
                let updateData = {
                    pipelineId: opp.pipelineId,
                    pipelineStageId: opp.pipelineStageId,
                    status: finalStatus
                };
                
                if (userId) {
                    updateData.assignedTo = userId; // User assign ho raha hai yahan
                }

                await rest_api_call(`opportunities/${opp.id}`, 'PUT', JSON.stringify(updateData), {
                    json: true,
                    headers: { Version: "2021-07-28" }
                });

                // STEP C: UPDATE CONTACT (Company Name)
                if (opp.contactId) {
                    await rest_api_call(`contacts/${opp.contactId}`, 'PUT', JSON.stringify({
                        companyName: record["Associated Company (Primary)"] || ""
                    }), { json: true, headers: { Version: "2021-07-28" } });
                }

                console.log(`%c ✅ Done: ${email} | Owner: ${ownerName || 'None'} | Status: ${finalStatus}`, "color: #00ff00");
            }
        } catch (e) {
            console.error(`❌ Error:`, e.message);
        }
    }

    // 3. Execution (Batches of 5)
    console.log(`🚀 Starting full migration for ${data.length} records...`);
    for (let i = 0; i < data.length; i += 5) {
        let chunk = data.slice(i, i + 5);
        await Promise.allSettled(chunk.map(processRecord));
        await new Promise(r => setTimeout(r, 2000)); 
    }

    console.log("%c 🎉 ALL UPDATED SUCCESSFULLY!", "color: yellow; font-size: 20px; font-weight: bold;");
}

await startFullMigration();