(() => {
  const companyCards = document.querySelectorAll('.Nv2PK'); // Each business card
  let leads = [];

  companyCards.forEach(card => {
    const name = card.querySelector('.qBF1Pd')?.innerText?.trim() || ""; // Business name
    const category = card.querySelector('.W4Efsd span span')?.innerText?.trim() || ""; // Business type
    const rating = card.querySelector('[aria-label*="stars"]')?.getAttribute('aria-label') || ""; // Ratings
    const address = [...card.querySelectorAll('.W4Efsd span')]
      .map(span => span.innerText)
      .filter(text => text.match(/[0-9]/) || text.includes(','))
      .join(', ');
    const phone = card.querySelector('.UsdlK')?.innerText?.trim() || "";
    const status = card.querySelector('[style*="color"]')?.innerText?.trim() || "";
    const link = card.querySelector('a.hfpxzc')?.href || "";

    if (name) {
      leads.push({ name, category, rating, address, phone, status, link });
    }
  });

  console.log("✅ Total Leads Found:", leads.length);
  console.table(leads);
})();