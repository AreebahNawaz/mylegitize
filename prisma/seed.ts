/**
 * Legitize — US Compliance Rules Seed (SQLite version)
 * Simplified seed for local development
 */

import { PrismaClient, BusinessType, LegalStructure, JurisdictionLevel } from "@prisma/client";

const prisma = new PrismaClient({
  log: ["error", "warn"],
});

async function main() {
  console.log("🌱 Starting seed...");

  // Clear existing data
  await prisma.complianceRule.deleteMany();
  await prisma.user.deleteMany();

  // Create a test user (with password hash for testing)
  const bcrypt = await import("bcryptjs");
  const hashedPassword = await bcrypt.hash("password123", 12);
  
  const user = await prisma.user.create({
    data: {
      email: "test@example.com",
      name: "Test User",
      emailVerified: new Date(),
      passwordHash: hashedPassword,
    },
  });
  console.log(`✅ Created test user: ${user.email} (password: password123)`);

  // Create basic compliance rules
  const rules = [
    {
      shortName: "EIN",
      name: "Employer Identification Number",
      description: "Federal tax ID for businesses, required for hiring employees, opening bank accounts, filing taxes",
      whyNeeded: "Required by IRS for all businesses with employees, and recommended for all registered businesses",
      penalty: "Cannot hire employees, open business bank accounts, or file business taxes",
      penaltyAmount: 0,
      estimatedCost: "Free",
      officialPortal: "https://www.irs.gov/ein",
      issuingAuthority: "IRS",
      jurisdictionLevel: "FEDERAL" as JurisdictionLevel,
      applicableTo: [BusinessType.RESTAURANT, BusinessType.RETAIL, BusinessType.SERVICES, BusinessType.MANUFACTURING, BusinessType.IMPORT_EXPORT, BusinessType.ECOMMERCE, BusinessType.CONSTRUCTION, BusinessType.HEALTHCARE, BusinessType.EDUCATION, BusinessType.NONPROFIT, BusinessType.OTHER],
      applicableStates: [],
      requiredForActivities: [],
      requiredForStructures: [],
      renewalPeriodDays: null,
    },
    {
      shortName: "BUSINESS_LICENSE",
      name: "State Business License",
      description: "Basic registration to operate legally within a state",
      whyNeeded: "Required by all states for any business operating within state boundaries",
      penalty: "Fines up to $10,000, business closure, legal liability",
      penaltyAmount: 10000,
      estimatedCost: "$50–$500",
      officialPortal: null,
      issuingAuthority: "State Secretary of State",
      jurisdictionLevel: "STATE" as JurisdictionLevel,
      applicableTo: [BusinessType.RESTAURANT, BusinessType.RETAIL, BusinessType.SERVICES, BusinessType.MANUFACTURING, BusinessType.IMPORT_EXPORT, BusinessType.ECOMMERCE, BusinessType.CONSTRUCTION, BusinessType.HEALTHCARE, BusinessType.EDUCATION, BusinessType.NONPROFIT, BusinessType.OTHER],
      applicableStates: ["CA", "TX", "NY", "FL", "IL", "PA", "OH", "GA", "NC", "MI"],
      requiredForActivities: [],
      requiredForStructures: [],
      renewalPeriodDays: 365,
    },
    {
      shortName: "SALES_TAX_PERMIT",
      name: "Sales Tax Permit / Seller's Permit",
      description: "Authorization to collect sales tax from customers",
      whyNeeded: "Required in all states with sales tax if selling taxable goods or services",
      penalty: "Fines + back taxes + interest, criminal charges for tax evasion",
      penaltyAmount: 25000,
      estimatedCost: "Free–$100",
      officialPortal: null,
      issuingAuthority: "State Department of Revenue",
      jurisdictionLevel: "STATE" as JurisdictionLevel,
      applicableTo: [BusinessType.RESTAURANT, BusinessType.RETAIL, BusinessType.ECOMMERCE, BusinessType.SERVICES],
      applicableStates: ["CA", "TX", "NY", "FL", "IL", "PA", "OH", "GA", "NC", "MI"],
      requiredForActivities: ["retail_sales", "online_sales", "food_service"],
      requiredForStructures: [],
      renewalPeriodDays: null,
    },
  ];

  for (const rule of rules) {
    await prisma.complianceRule.create({
      data: {
        shortName: rule.shortName,
        name: rule.name,
        description: rule.description,
        whyNeeded: rule.whyNeeded,
        penalty: rule.penalty,
        penaltyAmount: rule.penaltyAmount,
        estimatedCost: rule.estimatedCost,
        officialPortal: rule.officialPortal,
        issuingAuthority: rule.issuingAuthority,
        jurisdictionLevel: rule.jurisdictionLevel,
        applicableTo: rule.applicableTo,
        applicableStates: rule.applicableStates,
        requiredForActivities: rule.requiredForActivities,
        requiredForStructures: rule.requiredForStructures,
        renewalPeriodDays: rule.renewalPeriodDays,
        isActive: true,
        lastVerified: new Date(),
        verifiedBy: "seed",
      },
    });
  }

  console.log(`✅ Created ${rules.length} compliance rules`);
  console.log("🌱 Seed completed!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });