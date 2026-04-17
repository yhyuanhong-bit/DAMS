import "dotenv/config";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed in production — seed.ts wipes all tables");
  }

  const defaultPwd =
    process.env.SEED_DEFAULT_PASSWORD && process.env.SEED_DEFAULT_PASSWORD.length >= 8
      ? process.env.SEED_DEFAULT_PASSWORD
      : randomBytes(12).toString("base64url");
  const sharedHash = await bcrypt.hash(defaultPwd, 10);

  console.log("Seeding database...");
  console.log(`  Default password for all seeded users: ${defaultPwd}`);
  console.log("  (override with SEED_DEFAULT_PASSWORD env; rotate immediately after first login)");

  // Clean existing data (idempotent)
  await prisma.auditLog.deleteMany();
  await prisma.stagingRow.deleteMany();
  await prisma.aliasRequest.deleteMany();
  await prisma.lifecycleEvent.deleteMany();
  await prisma.server.deleteMany();
  await prisma.dataCenter.deleteMany();
  await prisma.user.deleteMany();
  await prisma.dictionary.deleteMany();
  // Delete children before parents
  await prisma.organization.deleteMany({ where: { level: "BU" } });
  await prisma.organization.deleteMany({ where: { level: "BG" } });
  await prisma.organization.deleteMany({ where: { level: "SubGroup" } });
  await prisma.organization.deleteMany({ where: { level: "Group" } });

  // ─── Organizations ───
  const titanGlobal = await prisma.organization.create({
    data: {
      level: "Group",
      name: "TITAN Global",
      code: "TITAN",
    },
  });

  // SubGroups
  const subGroups = await Promise.all([
    prisma.organization.create({
      data: {
        level: "SubGroup",
        name: "中央資訊 (Central IT)",
        code: "CENTRAL-IT",
        parentId: titanGlobal.id,
      },
    }),
    prisma.organization.create({
      data: {
        level: "SubGroup",
        name: "Americas SubGroup",
        code: "AMERICAS",
        parentId: titanGlobal.id,
      },
    }),
    prisma.organization.create({
      data: {
        level: "SubGroup",
        name: "EMEA SubGroup",
        code: "EMEA",
        parentId: titanGlobal.id,
      },
    }),
  ]);

  const [centralIT, americas, emea] = subGroups;

  // BGs
  const bgs = await Promise.all([
    prisma.organization.create({
      data: {
        level: "BG",
        name: "雲端基礎設施 (Cloud Infra BG)",
        code: "CLOUD-INFRA",
        parentId: centralIT.id,
      },
    }),
    prisma.organization.create({
      data: {
        level: "BG",
        name: "企業應用 (Enterprise Apps BG)",
        code: "ENT-APPS",
        parentId: centralIT.id,
      },
    }),
    prisma.organization.create({
      data: {
        level: "BG",
        name: "North America Operations BG",
        code: "NA-OPS",
        parentId: americas.id,
      },
    }),
    prisma.organization.create({
      data: {
        level: "BG",
        name: "Latin America BG",
        code: "LATAM",
        parentId: americas.id,
      },
    }),
    prisma.organization.create({
      data: {
        level: "BG",
        name: "Europe Operations BG",
        code: "EU-OPS",
        parentId: emea.id,
      },
    }),
  ]);

  const [cloudInfra, entApps, naOps, latam, euOps] = bgs;

  // BUs
  await Promise.all([
    prisma.organization.create({
      data: {
        level: "BU",
        name: "主機代管 (Hosting BU)",
        code: "HOSTING",
        parentId: cloudInfra.id,
      },
    }),
    prisma.organization.create({
      data: {
        level: "BU",
        name: "網路維運 (Network Ops BU)",
        code: "NET-OPS",
        parentId: cloudInfra.id,
      },
    }),
    prisma.organization.create({
      data: {
        level: "BU",
        name: "ERP Services BU",
        code: "ERP-SVC",
        parentId: entApps.id,
      },
    }),
    prisma.organization.create({
      data: {
        level: "BU",
        name: "NYC Data Services BU",
        code: "NYC-DS",
        parentId: naOps.id,
      },
    }),
    prisma.organization.create({
      data: {
        level: "BU",
        name: "São Paulo BU",
        code: "SP-BU",
        parentId: latam.id,
      },
    }),
    prisma.organization.create({
      data: {
        level: "BU",
        name: "Frankfurt Ops BU",
        code: "FRA-OPS",
        parentId: euOps.id,
      },
    }),
  ]);

  console.log("  Organizations: 15 created");

  // ─── Users ───
  const users = await Promise.all([
    prisma.user.create({
      data: {
        username: "admin",
        passwordHash: sharedHash,
        name: "系統管理員 (System Admin)",
        role: "central_admin",
        orgCode: "TITAN",
        clearanceLevel: 5,
      },
    }),
    prisma.user.create({
      data: {
        username: "subadmin",
        passwordHash: sharedHash,
        name: "林志明 (Lin Zhiming)",
        role: "subgroup_admin",
        orgCode: "CENTRAL-IT",
        clearanceLevel: 4,
      },
    }),
    prisma.user.create({
      data: {
        username: "auditor",
        passwordHash: sharedHash,
        name: "張雅琪 (Zhang Yaqi)",
        role: "audit_compliance",
        orgCode: "TITAN",
        clearanceLevel: 3,
      },
    }),
    prisma.user.create({
      data: {
        username: "operator",
        passwordHash: sharedHash,
        name: "陳威廷 (Chen Weiting)",
        role: "inventory_operator",
        orgCode: "CLOUD-INFRA",
        clearanceLevel: 2,
      },
    }),
    prisma.user.create({
      data: {
        username: "guest",
        passwordHash: sharedHash,
        name: "Guest Viewer",
        role: "guest_viewer",
        orgCode: "AMERICAS",
        clearanceLevel: 1,
      },
    }),
  ]);

  console.log("  Users: 5 created");

  // ─── Dictionary ───
  const dictEntries = [
    // Brands
    { category: "Brand", standardVal: "Dell", aliasVals: ["DELL", "Dell Inc.", "Dell Inc", "dell inc", "Dell Technologies", "戴爾"] },
    { category: "Brand", standardVal: "HP", aliasVals: ["HPE", "hp", "Hewlett Packard", "Hewlett-Packard", "HP Inc", "HP Inc.", "惠普"] },
    { category: "Brand", standardVal: "Cisco", aliasVals: ["CISCO", "Cisco Systems", "思科"] },
    { category: "Brand", standardVal: "IBM", aliasVals: ["ibm", "IBM Corp", "國際商業機器"] },
    { category: "Brand", standardVal: "Lenovo", aliasVals: ["LENOVO", "Lenovo Group", "聯想"] },
    { category: "Brand", standardVal: "Supermicro", aliasVals: ["SUPERMICRO", "Super Micro", "超微"] },
    { category: "Brand", standardVal: "Huawei", aliasVals: ["HUAWEI", "华为", "華為"] },
    { category: "Brand", standardVal: "Inspur", aliasVals: ["INSPUR", "浪潮", "inspur"] },
    // Countries
    { category: "Country", standardVal: "United States", aliasVals: ["US", "USA", "美國", "美国"] },
    { category: "Country", standardVal: "Germany", aliasVals: ["DE", "Deutschland", "德國", "德国"] },
    { category: "Country", standardVal: "Singapore", aliasVals: ["SG", "新加坡"] },
    { category: "Country", standardVal: "Taiwan", aliasVals: ["TW", "台灣", "台湾"] },
    { category: "Country", standardVal: "Japan", aliasVals: ["JP", "日本"] },
    { category: "Country", standardVal: "Australia", aliasVals: ["AU", "澳洲", "澳大利亚"] },
    { category: "Country", standardVal: "Brazil", aliasVals: ["BR", "巴西", "Brasil"] },
    // Departments
    { category: "Dept", standardVal: "IT Operations", aliasVals: ["IT Ops", "資訊維運", "IT运维"] },
    { category: "Dept", standardVal: "R&D", aliasVals: ["Research", "研發", "研发"] },
    { category: "Dept", standardVal: "Finance", aliasVals: ["FIN", "財務", "财务"] },
    { category: "Dept", standardVal: "Marketing", aliasVals: ["MKT", "行銷", "市场"] },
    // Statuses
    { category: "Status", standardVal: "Active", aliasVals: ["active", "運行中", "在线"] },
    { category: "Status", standardVal: "Standby", aliasVals: ["standby", "待機", "备用"] },
    { category: "Status", standardVal: "Down", aliasVals: ["down", "offline", "停機", "离线"] },
    // Units
    { category: "Unit", standardVal: "TB", aliasVals: ["tb", "Terabyte", "T"] },
    { category: "Unit", standardVal: "GB", aliasVals: ["gb", "Gigabyte", "G"] },
  ];

  await Promise.all(
    dictEntries.map((entry) =>
      prisma.dictionary.create({ data: entry })
    )
  );

  console.log(`  Dictionary: ${dictEntries.length} created`);

  // ─── Data Centers ───
  const dcData = [
    { name: "FRA-02_EXA Frankfurt", location: "Frankfurt, Germany", country: "Germany", factory: "Equinix FR5", building: "Building A", floor: "2F", ownerUnitCode: "FRA-OPS", status: "operational", thermalEfficiency: 1.35, networkLoad: 0.72 },
    { name: "SIN-04_CORE Singapore", location: "Singapore", country: "Singapore", factory: "Digital Realty SIN10", building: "Tower 2", floor: "3F", ownerUnitCode: "CENTRAL-IT", status: "operational", thermalEfficiency: 1.45, networkLoad: 0.85 },
    { name: "NYC-01_EDGE New York", location: "New York, USA", country: "United States", factory: "CoreSite NY2", building: "Main", floor: "1F", ownerUnitCode: "NYC-DS", status: "operational", thermalEfficiency: 1.28, networkLoad: 0.68 },
    { name: "SYD-02_BETA Sydney", location: "Sydney, Australia", country: "Australia", factory: "NextDC S2", building: "South Wing", floor: "4F", ownerUnitCode: "CENTRAL-IT", status: "staging", thermalEfficiency: 1.52, networkLoad: 0.31 },
    { name: "TPE-01_MAIN Taipei", location: "Taipei, Taiwan", country: "Taiwan", factory: "Chief Telecom TPC1", building: "Tower A", floor: "7F", ownerUnitCode: "CLOUD-INFRA", status: "operational", thermalEfficiency: 1.41, networkLoad: 0.79 },
    { name: "TKY-03_NOVA Tokyo", location: "Tokyo, Japan", country: "Japan", factory: "NTT Osaki", building: "DC-3", floor: "5F", ownerUnitCode: "CENTRAL-IT", status: "operational", thermalEfficiency: 1.32, networkLoad: 0.91 },
    { name: "GRU-01_SAO São Paulo", location: "São Paulo, Brazil", country: "Brazil", factory: "Ascenty SP4", building: "Bloco B", floor: "2F", ownerUnitCode: "SP-BU", status: "operational", thermalEfficiency: 1.58, networkLoad: 0.55 },
    { name: "LAX-02_WEST Los Angeles", location: "Los Angeles, USA", country: "United States", factory: "CoreSite LA3", building: "West Hall", floor: "1F", ownerUnitCode: "NA-OPS", status: "maintenance", thermalEfficiency: 1.39, networkLoad: 0.12 },
  ];

  const dataCenters = await Promise.all(
    dcData.map((dc) => prisma.dataCenter.create({ data: dc }))
  );

  console.log(`  Data Centers: ${dataCenters.length} created`);

  // ─── Servers ───
  const brands = ["Dell", "HP", "Cisco", "IBM", "Lenovo", "Supermicro", "Huawei", "Inspur"];
  const models: Record<string, string[]> = {
    Dell: ["PowerEdge R750", "PowerEdge R650", "PowerEdge R760"],
    HP: ["ProLiant DL380 Gen10", "ProLiant DL360 Gen11", "Synergy 480 Gen10"],
    Cisco: ["UCS C240 M7", "UCS C220 M6", "UCS B200 M6"],
    IBM: ["Power10 S1022", "Power10 E1050", "LinuxONE III LT1"],
    Lenovo: ["ThinkSystem SR650 V3", "ThinkSystem SR630 V3", "ThinkAgile HX3375"],
    Supermicro: ["SYS-620U-TNR", "SYS-221H-TNR", "SYS-120U-TNR"],
    Huawei: ["FusionServer 2288H V7", "FusionServer 2488H V7"],
    Inspur: ["NF5280M7", "NF5180M6", "NF8480M7"],
  };
  const statuses = ["active", "active", "active", "active", "standby", "down", "standardized"];
  const cpuModels = [
    "Intel Xeon Gold 6442Y", "Intel Xeon Platinum 8480+", "AMD EPYC 9654",
    "AMD EPYC 9554", "Intel Xeon Gold 6526Y", "Intel Xeon Silver 4410Y",
  ];
  const memoryTypes = ["DDR5-4800", "DDR5-5600", "DDR4-3200"];
  const storageTypes = ["NVMe SSD", "SAS SSD", "SATA SSD", "SAS HDD"];
  const subGroupCodes = ["CENTRAL-IT", "AMERICAS", "EMEA"];
  const bgCodes = ["CLOUD-INFRA", "ENT-APPS", "NA-OPS", "LATAM", "EU-OPS"];
  const buCodes = ["HOSTING", "NET-OPS", "ERP-SVC", "NYC-DS", "SP-BU", "FRA-OPS"];

  const serverRecords = [];
  for (let i = 0; i < 50; i++) {
    const brand = brands[i % brands.length];
    const modelList = models[brand];
    const serverModel = modelList[i % modelList.length];
    const dcIdx = i % dataCenters.length;
    const sn = `SN${String(i + 1).padStart(4, "0")}${brand.substring(0, 3).toUpperCase()}${String(Math.floor(Math.random() * 9000) + 1000)}`;

    serverRecords.push({
      sn: sn.toUpperCase(),
      assetTag: `TITAN-${String(2024000 + i)}`,
      brand,
      model: serverModel,
      mgmtIp: `10.${100 + dcIdx}.${Math.floor(i / 8)}.${(i % 254) + 1}`,
      dataCenterId: dataCenters[dcIdx].id,
      subGroup: subGroupCodes[i % subGroupCodes.length],
      businessGroup: bgCodes[i % bgCodes.length],
      businessDivision: buCodes[i % buCodes.length],
      status: statuses[i % statuses.length],
      uploaderUnitCode: buCodes[i % buCodes.length],
      lastModifiedBy: users[i % users.length].username,
      sanitized: i % 7 === 0,
      cpuModel: cpuModels[i % cpuModels.length],
      cpuCores: [32, 48, 64, 96, 128][i % 5],
      cpuThreads: [64, 96, 128, 192, 256][i % 5],
      cpuClockGhz: parseFloat((2.0 + (i % 15) * 0.1).toFixed(1)),
      cpuUtilization: parseFloat((10 + Math.random() * 80).toFixed(1)),
      memoryTotalTb: parseFloat(([0.256, 0.512, 1.0, 2.0, 4.0][i % 5]).toFixed(3)),
      memoryType: memoryTypes[i % memoryTypes.length],
      memoryModules: `${[8, 16, 32][i % 3]}x ${[16, 32, 64][i % 3]}GB`,
      memoryUtilization: parseFloat((15 + Math.random() * 70).toFixed(1)),
      storageTotalTb: parseFloat(([3.84, 7.68, 15.36, 30.72, 61.44][i % 5]).toFixed(2)),
      storageType: storageTypes[i % storageTypes.length],
      storageRaidConfig: ["RAID 1", "RAID 5", "RAID 6", "RAID 10", "JBOD"][i % 5],
      networkInterfaces: [
        { name: "eth0", speed: "25GbE", ip: `10.${100 + dcIdx}.${Math.floor(i / 8)}.${(i % 254) + 1}` },
        { name: "eth1", speed: "100GbE", ip: `10.${200 + dcIdx}.${Math.floor(i / 8)}.${(i % 254) + 1}` },
      ],
    });
  }

  await Promise.all(
    serverRecords.map((s) => prisma.server.create({ data: s }))
  );

  console.log(`  Servers: ${serverRecords.length} created`);

  // ─── Lifecycle Events ───
  const lifecycleData: Array<{ serverId: string; event: string; actor: string; detail: string; createdAt: Date }> = [];
  const eventTypes = ["procurement", "deployment", "maintenance", "firmware_update", "migration", "audit"];
  const actors = ["admin", "operator", "subadmin", "system"];

  for (let i = 0; i < serverRecords.length; i++) {
    const serverSn = serverRecords[i].sn;
    const numEvents = 3 + (i % 4); // 3-6 events per server
    for (let j = 0; j < numEvents; j++) {
      lifecycleData.push({
        serverId: serverSn,
        event: eventTypes[j % eventTypes.length],
        actor: actors[j % actors.length],
        detail: [
          `Purchased from ${serverRecords[i].brand} distributor, PO#TIT-${2024000 + i}`,
          `Deployed to rack ${String.fromCharCode(65 + (i % 8))}${j + 1} at ${dcData[i % dcData.length].name}`,
          `Scheduled maintenance: firmware update to v${3 + j}.${j * 2}.1`,
          `Firmware updated: BMC v${2 + j}.${j}.0 → v${3 + j}.${j * 2}.1`,
          `Migrated from ${dcData[i % dcData.length].name} to ${dcData[(i + 1) % dcData.length].name}`,
          `Annual compliance audit passed, certificate #AUD-${2026000 + i * 10 + j}`,
        ][j % 6],
        createdAt: new Date(Date.now() - (180 - j * 30) * 24 * 60 * 60 * 1000),
      });
    }
  }

  await Promise.all(
    lifecycleData.map((e) => prisma.lifecycleEvent.create({ data: e }))
  );

  console.log(`  Lifecycle Events: ${lifecycleData.length} created`);

  // ─── Alias Requests ───
  const aliasRequests = [
    { proposedAlias: "戴尔服务器", targetStandard: "Dell", confidence: 0.92, requestor: "operator", region: "APAC", status: "pending" },
    { proposedAlias: "HPE ProLiant", targetStandard: "HP", confidence: 0.95, requestor: "subadmin", region: "EMEA", status: "pending" },
    { proposedAlias: "思科路由", targetStandard: "Cisco", confidence: 0.88, requestor: "operator", region: "APAC", status: "pending" },
    { proposedAlias: "Lenovo SR", targetStandard: "Lenovo", confidence: 0.79, requestor: "operator", region: "AMERICAS", status: "pending" },
    { proposedAlias: "超微伺服器", targetStandard: "Supermicro", confidence: 0.91, requestor: "subadmin", region: "APAC", status: "pending" },
    { proposedAlias: "美国纽约", targetStandard: "United States", confidence: 0.85, requestor: "operator", region: "AMERICAS", status: "pending" },
    { proposedAlias: "新加坡DC", targetStandard: "Singapore", confidence: 0.97, requestor: "operator", region: "APAC", status: "pending" },
    { proposedAlias: "IT維運部", targetStandard: "IT Operations", confidence: 0.90, requestor: "subadmin", region: "APAC", status: "pending" },
    { proposedAlias: "R and D", targetStandard: "R&D", confidence: 0.93, requestor: "operator", region: "EMEA", status: "pending" },
    { proposedAlias: "華為服務器", targetStandard: "Huawei", confidence: 0.86, requestor: "operator", region: "APAC", status: "pending" },
  ];

  await Promise.all(
    aliasRequests.map((ar) => prisma.aliasRequest.create({ data: ar }))
  );

  console.log(`  Alias Requests: ${aliasRequests.length} created`);

  // ─── Staging Rows ───
  const batchId = "BATCH-20260415-001";
  const stagingStatuses = ["ready", "ready", "auto_corrected", "auto_corrected", "action_required"];
  const stagingRows = [];

  for (let i = 0; i < 15; i++) {
    const status = stagingStatuses[i % stagingStatuses.length];
    stagingRows.push({
      batchId,
      assetId: `IMP-${String(i + 1).padStart(4, "0")}`,
      type: ["server", "switch", "storage"][i % 3],
      location: dcData[i % dcData.length].name,
      sourceAlias: [
        "Dell Inc.", "HPE", "思科", "ibm", "LENOVO",
        "Super Micro", "华为", "INSPUR", "Dell Technologies",
        "Hewlett Packard", "Cisco Systems", "IBM Corp",
        "Lenovo Group", "超微", "浪潮",
      ][i],
      status,
      correctedValue: status === "auto_corrected" ? brands[i % brands.length] : null,
      originalValue: status !== "ready" ? [
        "Dell Inc.", "HPE", "思科", "ibm", "LENOVO",
        "Super Micro", "华为", "INSPUR", "Dell Technologies",
        "Hewlett Packard", "Cisco Systems", "IBM Corp",
        "Lenovo Group", "超微", "浪潮",
      ][i] : null,
      matchConfidence: status === "action_required" ? parseFloat((0.3 + Math.random() * 0.3).toFixed(2)) : status === "auto_corrected" ? parseFloat((0.8 + Math.random() * 0.19).toFixed(2)) : null,
      suggestedMatch: status === "action_required" ? brands[i % brands.length] : null,
      committed: false,
    });
  }

  await Promise.all(
    stagingRows.map((sr) => prisma.stagingRow.create({ data: sr }))
  );

  console.log(`  Staging Rows: ${stagingRows.length} created`);

  // ─── Audit Logs ───
  const auditActions = ["create", "update", "login", "approve", "reject", "import", "delete"];
  const auditEntities = ["server", "datacenter", "organization", "dictionary", "user"];
  const auditLogs = [];

  for (let i = 0; i < 20; i++) {
    auditLogs.push({
      action: auditActions[i % auditActions.length],
      entity: auditEntities[i % auditEntities.length],
      entityId: i < 10 ? serverRecords[i].sn : null,
      actor: users[i % users.length].username,
      detail: [
        "Created new server record via bulk import",
        "Updated server status from standby to active",
        "User login from IP 10.0.1.42",
        "Approved alias mapping: HPE → HP",
        "Rejected alias: invalid brand name",
        "Bulk import batch BATCH-20260410-003 completed (42 records)",
        "Removed decommissioned server from inventory",
        "Created new data center record for TPE-01_MAIN",
        "Updated organization hierarchy: added BU under CLOUD-INFRA",
        "Added dictionary entry: Brand/Inspur",
        "Server firmware audit completed",
        "Updated data center thermal efficiency rating",
        "User login from IP 10.0.2.88",
        "Approved alias mapping: 思科 → Cisco",
        "Rejected duplicate staging row",
        "Bulk import batch BATCH-20260412-001 started",
        "Deleted test organization record",
        "Created new user account for auditor",
        "Updated RBAC permissions for inventory_operator role",
        "System backup completed successfully",
      ][i],
      metadata: { ip: `10.0.${Math.floor(i / 5)}.${(i * 7) % 254 + 1}`, userAgent: "DAMS-Console/1.0" },
      createdAt: new Date(Date.now() - (20 - i) * 3600 * 1000),
    });
  }

  await Promise.all(
    auditLogs.map((al) => prisma.auditLog.create({ data: al }))
  );

  console.log(`  Audit Logs: ${auditLogs.length} created`);

  console.log("\nSeed complete!");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
