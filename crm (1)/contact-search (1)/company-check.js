(async function() {
  // ========== COMPANY CHECK ==========
  const ALLOWED_COMPANY_IDS = ['rHeeTqIodIPieyG13Iuz']; // Sirf yeh ID chalegi
  
  try {
    let companyId = null;
    
    // Get company ID from GHL
    if (typeof AppUtils !== 'undefined' && AppUtils.Utilities && AppUtils.Utilities.getCompany) {
      const company = await AppUtils.Utilities.getCompany();
      companyId = company?.id;
      console.log('Company ID:', companyId);
    }
    

    if (!companyId || !ALLOWED_COMPANY_IDS.includes(companyId)) {
      console.error('❌ Company not authorized! Script blocked.');
      return;
    }
    
    console.log('✅ Company verified! Running script...');
    







    
    
    // ============================================================
    
  } catch (error) {
    console.error('Company check error:', error);
  }
})();