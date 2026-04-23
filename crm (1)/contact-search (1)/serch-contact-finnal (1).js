// Search Button Create
var targetElement = document.getElementById('66e8ad73b067b341ec290cf0');
var searchButton = document.createElement('button');
searchButton.innerText = 'Search';
searchButton.style.marginLeft = '10px';
searchButton.style.padding = '10px 20px';
searchButton.style.borderRadius = '8px';
searchButton.style.border = 'none';
searchButton.style.backgroundColor = '#007bff';
searchButton.style.color = '#fff';
searchButton.style.cursor = 'pointer';
targetElement.parentNode.insertBefore(searchButton, targetElement.nextSibling);

// Sample Data
const sampleData = Array.from({ length: 53 }, (_, i) => ({
  id: i + 1,
  title: `Product ${i + 1}`,
  description: `This is the description for product ${i + 1}.`
}));

// Create Popup
function createSearchPopup() {
  // Backdrop
  const backdrop = document.createElement('div');
  backdrop.style.cssText = `
    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
    background: rgba(0,0,0,0.4); backdrop-filter: blur(5px);
    display: flex; justify-content: center; align-items: center;
    z-index: 9999;
  `;

  // Popup
  const popup = document.createElement('div');
  popup.style.cssText = `
    background: #fff; padding: 30px; border-radius: 12px;
    box-shadow: 0 8px 20px rgba(0,0,0,0.2); width: 90%;
    max-width: 500px; position: relative; animation: fadeIn 0.3s ease;
    max-height: 90%; overflow-y: auto;
  `;

  // Close Button
  const closeBtn = document.createElement('button');
  closeBtn.innerHTML = '&times;';
  closeBtn.style.cssText = `
    position: absolute; top: 15px; right: 15px; background: transparent;
    border: none; font-size: 24px; cursor: pointer; color: #333;
  `;

  // Input Field
  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = 'Search...';
  input.style.cssText = `
    width: 100%; padding: 12px 16px; margin-top: 20px;
    border: 1px solid #ccc; border-radius: 8px; font-size: 16px;
  `;

  // Spinner
  const spinner = document.createElement('div');
  spinner.style.cssText = `
    width: 30px; height: 30px; margin: 20px auto;
    border: 4px solid #ccc; border-top-color: #007bff;
    border-radius: 50%; animation: spin 1s linear infinite;
    display: none;
  `;

  // Results Container
  const resultsContainer = document.createElement('div');
  resultsContainer.style.marginTop = '20px';

  // Pagination
  const pagination = document.createElement('div');
  pagination.style.cssText = `
    display: flex; justify-content: center; gap: 10px; margin-top: 20px;
  `;

  // Append Elements
  popup.append(closeBtn, input, spinner, resultsContainer, pagination);
  backdrop.appendChild(popup);
  document.body.appendChild(backdrop);

  input.focus(); // Autofocus

  // Functions
  function showResults(query = '', page = 1) {
    spinner.style.display = 'block';
    resultsContainer.innerHTML = '';
    pagination.innerHTML = '';

    setTimeout(() => {
      spinner.style.display = 'none';
      let filtered = sampleData.filter(item =>
        item.title.toLowerCase().includes(query.toLowerCase())
      );

      if (filtered.length === 0) {
        resultsContainer.innerHTML = '<p style="text-align:center;">No results found.</p>';
        return;
      }

      const resultsPerPage = 10;
      const start = (page - 1) * resultsPerPage;
      const end = start + resultsPerPage;
      const paginatedResults = filtered.slice(start, end);

      paginatedResults.forEach(item => {
        const card = document.createElement('div');
        card.style.cssText = `
          border: 1px solid #eee; padding: 15px; border-radius: 8px;
          margin-bottom: 10px; background: #f9f9f9;
        `;
        card.innerHTML = `<h3 style="margin:0 0 10px;">${item.title}</h3><p style="margin:0;">${item.description}</p>`;
        resultsContainer.appendChild(card);
      });

      // Pagination Buttons
      const totalPages = Math.ceil(filtered.length / resultsPerPage);
      for (let i = 1; i <= totalPages; i++) {
        const btn = document.createElement('button');
        btn.innerText = i;
        btn.style.cssText = `
          padding: 8px 12px; border: none; background: ${i === page ? '#007bff' : '#ddd'};
          color: ${i === page ? '#fff' : '#000'}; border-radius: 6px; cursor: pointer;
        `;
        btn.addEventListener('click', () => showResults(query, i));
        pagination.appendChild(btn);
      }
    }, 800);
  }

  // Event Listeners
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      showResults(input.value);
    }
  });

  closeBtn.addEventListener('click', () => document.body.removeChild(backdrop));

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) document.body.removeChild(backdrop);
  });

  document.addEventListener('keydown', function escListener(e) {
    if (e.key === 'Escape') {
      document.body.removeChild(backdrop);
      document.removeEventListener('keydown', escListener);
    }
  });
}

// Button Click Listener
searchButton.addEventListener('click', createSearchPopup);

// Animations CSS
const style = document.createElement('style');
style.innerHTML = `
@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
`;
document.head.appendChild(style);







const [token, authToken] =await Promise.all([getToken(), getAuthToken()])

fetch("https://backend.leadconnectorhq.com/contacts/search/2", {
    "headers": {
      "accept": "application/json, text/plain, */*",
      "accept-language": "en-GB,en-US;q=0.9,en;q=0.8",
      "authorization": "Bearer" ,token,
      "cache-control": "no-cache",
      "channel": "APP",
      "content-type": "application/json",
      "source": "WEB_USER",
      "token-id": "token",
      'version': '2021-07-28'
    },
    "body": "{\"locationId\":\"8gm7q9rR8M1dcm9kMsiq\",\"page\":1,\"pageLimit\":20,\"sort\":[],\"filters\":[{\"group\":\"OR\",\"filters\":[]}]}",
    "method": "POST",
  });





"  eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzb3VyY2UiOiJXRUJfVVNFUiIsImNoYW5uZWwiOiJBUFAiLCJzb3VyY2VJZCI6Im5vQUQ5RDJRZ0g0YUFKbTFSeE84Iiwic291cmNlTmFtZSI6IlNob2FpYkFsYW0gS2hhbiIsImNvbXBhbnlJZCI6ImlUTjZ6dWNCZVV1U1F0ekdQSmQ5IiwibWV0YSI6eyJ1c2VyUm9sZSI6ImFkbWluIiwidXNlclR5cGUiOiJhZ2VuY3kifSwiaWF0IjoxNzQ1ODcyNDMyLCJleHAiOjE3NDU4NzYwMzIsImp0aSI6IjY3ZmQ5OThlOWRkMWZlMGEwMGUxNTE0NSJ9.XG2rNYfrP_-16lpqbsC4o1aDbD6XVAc0uANDaQpz9iA"





  'eyJhbGciOiJSUzI1NiIsImtpZCI6IjNmOWEwNTBkYzRhZTgyOGMyODcxYzMyNTYzYzk5ZDUwMjc3ODRiZTUiLCJ0eXAiOiJKV1QifQ.eyJ1c2VyX2lkIjoibm9BRDlEMlFnSDRhQUptMVJ4TzgiLCJjb21wYW55X2lkIjoiaVRONnp1Y0JlVXVTUXR6R1BKZDkiLCJyb2xlIjoiYWRtaW4iLCJ0eXBlIjoiYWdlbmN5IiwibG9jYXRpb25zIjpbIjhnbTdxOXJSOE0xZGNtOWtNc2lxIiwiQjc2bU1wR0M0a2N0ZHZWYXVkb2siXSwidmVyc2lvbiI6MiwicGVybWlzc2lvbnMiOnsid29ya2Zsb3dzX2VuYWJsZWQiOnRydWUsIndvcmtmbG93c19yZWFkX29ubHkiOmZhbHNlfSwiaXNzIjoiaHR0cHM6Ly9zZWN1cmV0b2tlbi5nb29nbGUuY29tL2hpZ2hsZXZlbC1iYWNrZW5kIiwiYXVkIjoiaGlnaGxldmVsLWJhY2tlbmQiLCJhdXRoX3RpbWUiOjE3NDU1MjYyNjUsInN1YiI6Im5vQUQ5RDJRZ0g0YUFKbTFSeE84IiwiaWF0IjoxNzQ1ODcwNDIxLCJleHAiOjE3NDU4NzQwMjEsImZpcmViYXNlIjp7ImlkZW50aXRpZXMiOnt9LCJzaWduX2luX3Byb3ZpZGVyIjoiY3VzdG9tIn19.TfAVua_UwUF1zhQ8hSITqLQiDkCxOu_iWU1_DeSHTf0iMX-clHDA7BH91RSmU5BWK3mpoji21QHZ5Q5VUuzoda2OjIayw2yo6MyMBvhL97d4JFO2ssZKsHz7nNf5q02b3DNH8XvsWySSUTmB72TgoPxnatE7Jm4XVUs59QXXXnIfU5dIcDqSfQRfJqiW1Qqh7o-Qkz_RoJjQUPjj781jp2OpsPpzKYICCFyz18WEWMKs9K38evmY7RHUnlhIObXqq219XYYh10N29HIGFP3PBURUQ2z0wZ6AMoCq31Nt3pmnFLFQ3IRbl5JwwEeJP32pxcOVgg9nAbC8VnOlf1gOnA'