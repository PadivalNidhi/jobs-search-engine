const IND_SPONSOR_COMPANIES = [
    "ASML",
    "Booking.com",
    "Booking Holdings",
    "ING",
    "ING Bank",
    "Philips",
    "NXP",
    "NXP Semiconductors",
    "Adyen",
    "Shell",
    "Unilever",
    "AkzoNobel",
    "Heineken",
    "TomTom",
    "KLM",
    "Royal Dutch Airlines"
  ];
  
  function normalizeCompanyName(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/b\.v\./g, "")
      .replace(/bv/g, "")
      .replace(/n\.v\./g, "")
      .replace(/nv/g, "")
      .replace(/ltd/g, "")
      .replace(/limited/g, "")
      .replace(/holding/g, "")
      .replace(/holdings/g, "")
      .replace(/[^a-z0-9]/g, "");
  }
  
  function isIndRecognisedSponsor(companyName) {
    const normalizedCompany = normalizeCompanyName(companyName);
  
    return IND_SPONSOR_COMPANIES.some((sponsorName) => {
      const normalizedSponsor = normalizeCompanyName(sponsorName);
  
      return (
        normalizedCompany.includes(normalizedSponsor) ||
        normalizedSponsor.includes(normalizedCompany)
      );
    });
  }
  
  module.exports = {
    IND_SPONSOR_COMPANIES,
    isIndRecognisedSponsor
  };