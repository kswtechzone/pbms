import "dotenv/config"
import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import bcrypt from "bcryptjs"
import { randomBytes } from "node:crypto"

const adapter = new PrismaPg(process.env.DATABASE_URL!)
const prisma = new PrismaClient({ adapter })

function generateApiKey(): string {
  return `ksw_${randomBytes(32).toString("hex")}`
}

async function main() {
  const business = await prisma.business.upsert({
    where: { slug: "prisan_beauty_001" },
    update: {},
    create: {
      name: "Prisan Beauty",
      slug: "prisan_beauty_001",
      apiKey: generateApiKey(),
      currency: "USD",
    },
  })

  const password = await bcrypt.hash("admin123", 12)

  await prisma.user.upsert({
    where: { email_businessId: { email: "admin@prisan.com", businessId: business.id } },
    update: {},
    create: {
      email: "admin@prisan.com",
      password,
      name: "Admin",
      role: "admin",
      businessId: business.id,
    },
  })

  const managerPassword = await bcrypt.hash("manager123", 12)
  await prisma.user.upsert({
    where: { email_businessId: { email: "manager@prisan.com", businessId: business.id } },
    update: {},
    create: {
      email: "manager@prisan.com",
      password: managerPassword,
      name: "Manager",
      role: "manager",
      businessId: business.id,
    },
  })

  const cashierPassword = await bcrypt.hash("cashier123", 12)
  await prisma.user.upsert({
    where: { email_businessId: { email: "cashier@prisan.com", businessId: business.id } },
    update: {},
    create: {
      email: "cashier@prisan.com",
      password: cashierPassword,
      name: "Cashier",
      role: "cashier",
      businessId: business.id,
    },
  })

  const outlet = await prisma.outlet.upsert({
    where: { businessId_code: { businessId: business.id, code: "MAIN" } },
    update: {},
    create: {
      businessId: business.id,
      name: "Main Branch",
      code: "MAIN",
      address: "123 Main Street",
      phone: "+1-555-0100",
    },
  })

  const register = await prisma.register.upsert({
    where: { businessId_name: { businessId: business.id, name: "Main Register" } },
    update: {},
    create: {
      businessId: business.id,
      name: "Main Register",
    },
  })

  const services = await Promise.all([
    prisma.service.create({
      data: {
        businessId: business.id,
        name: "Classic Haircut",
        description: "Precision haircut tailored to your face shape and style preferences.",
        price: 45.00,
        durationMinutes: 45,
        category: "Hair",
      },
    }),
    prisma.service.create({
      data: {
        businessId: business.id,
        name: "Color & Highlights",
        description: "Full color application with balayage or foil highlights.",
        price: 120.00,
        durationMinutes: 120,
        category: "Hair",
      },
    }),
    prisma.service.create({
      data: {
        businessId: business.id,
        name: "Blowout & Style",
        description: "Professional blow-dry and styling for any occasion.",
        price: 55.00,
        durationMinutes: 45,
        category: "Hair",
      },
    }),
    prisma.service.create({
      data: {
        businessId: business.id,
        name: "Gel Manicure",
        description: "Long-lasting gel polish application with cuticle care.",
        price: 40.00,
        durationMinutes: 45,
        category: "Nails",
      },
    }),
    prisma.service.create({
      data: {
        businessId: business.id,
        name: "Pedicure Deluxe",
        description: "Relaxing foot soak, exfoliation, and polish application.",
        price: 55.00,
        durationMinutes: 60,
        category: "Nails",
      },
    }),
    prisma.service.create({
      data: {
        businessId: business.id,
        name: "Classic Facial",
        description: "Deep cleansing facial with steam, extraction, and mask.",
        price: 75.00,
        durationMinutes: 60,
        category: "Skincare",
      },
    }),
    prisma.service.create({
      data: {
        businessId: business.id,
        name: "Gold Leaf Facial",
        description: "Premium anti-aging facial with 24k gold leaf treatment.",
        price: 150.00,
        durationMinutes: 75,
        category: "Skincare",
      },
    }),
    prisma.service.create({
      data: {
        businessId: business.id,
        name: "Brow Sculpting",
        description: "Precision brow shaping with wax and tweezing.",
        price: 25.00,
        durationMinutes: 20,
        category: "Waxing",
      },
    }),
  ])

  const staffMembers = await Promise.all([
    prisma.staff.create({
      data: {
        businessId: business.id,
        employeeId: "EMP001",
        name: "Sophia Mitchell",
        role: "Senior Stylist",
        email: "sophia@prisan.com",
        schedule: JSON.stringify([
          { day: "Monday", start: "09:00", end: "17:00" },
          { day: "Tuesday", start: "09:00", end: "17:00" },
          { day: "Wednesday", start: "09:00", end: "17:00" },
          { day: "Thursday", start: "09:00", end: "17:00" },
          { day: "Friday", start: "09:00", end: "17:00" },
          { day: "Saturday", start: "10:00", end: "16:00" },
        ]),
      },
    }),
    prisma.staff.create({
      data: {
        businessId: business.id,
        employeeId: "EMP002",
        name: "Isabella Rossi",
        role: "Esthetician",
        email: "isabella@prisan.com",
        schedule: JSON.stringify([
          { day: "Monday", start: "10:00", end: "18:00" },
          { day: "Tuesday", start: "10:00", end: "18:00" },
          { day: "Wednesday", start: "10:00", end: "18:00" },
          { day: "Thursday", start: "10:00", end: "18:00" },
          { day: "Friday", start: "10:00", end: "18:00" },
        ]),
      },
    }),
    prisma.staff.create({
      data: {
        businessId: business.id,
        employeeId: "EMP003",
        name: "Amara Osei",
        role: "Nail Technician",
        email: "amara@prisan.com",
        schedule: JSON.stringify([
          { day: "Tuesday", start: "09:00", end: "17:00" },
          { day: "Wednesday", start: "09:00", end: "17:00" },
          { day: "Thursday", start: "09:00", end: "17:00" },
          { day: "Friday", start: "09:00", end: "17:00" },
          { day: "Saturday", start: "10:00", end: "16:00" },
          { day: "Sunday", start: "10:00", end: "16:00" },
        ]),
      },
    }),
  ])

  for (const service of services) {
    for (const staff of staffMembers) {
      const hairServices = ["Classic Haircut", "Color & Highlights", "Blowout & Style"]
      const nailServices = ["Gel Manicure", "Pedicure Deluxe"]
      const skinServices = ["Classic Facial", "Gold Leaf Facial"]
      const waxServices = ["Brow Sculpting"]

      if (
        (staff.role === "Senior Stylist" && hairServices.includes(service.name)) ||
        (staff.role === "Nail Technician" && nailServices.includes(service.name)) ||
        (staff.role === "Esthetician" && (skinServices.includes(service.name) || waxServices.includes(service.name)))
      ) {
        await prisma.staffService.create({
          data: { staffId: staff.id, serviceId: service.id },
        })
      }
    }
  }

  const saPassword = await bcrypt.hash("superadmin123", 12)

  await prisma.superAdmin.upsert({
    where: { email: "superadmin@kswms.com" },
    update: {},
    create: {
      email: "superadmin@kswms.com",
      password: saPassword,
      name: "Super Admin",
    },
  })

  console.log("Seed completed successfully")
  console.log(`Business: ${business.name} (${business.slug})`)
  console.log(`Outlet: ${outlet.name} (${outlet.code})`)
  console.log(`Register: ${register.name}`)
  console.log("Admin Login: admin@prisan.com / admin123")
  console.log("Manager Login: manager@prisan.com / manager123")
  console.log("Cashier Login: cashier@prisan.com / cashier123")
  console.log("Superadmin Login: superadmin@kswms.com / superadmin123")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
