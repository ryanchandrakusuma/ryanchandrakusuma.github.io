// Central data for the home page. Edit here, not in the templates.

export const person = {
  name: "Ryan Chandra Kusuma",
  role: "Data Engineer",
  secondaryRole: "Software Engineer",
  openTo: "Data Engineer and Software Engineer (backend) roles",
  location: "Jember, Indonesia · open to relocation",
  email: "w.rookie3ryan@gmail.com",
  github: "https://github.com/ryanchandrakusuma",
  linkedin: "https://linkedin.com/in/ryanchandrakusuma",
  whatsapp: "62895335797007", // international format, digits only (wa.me click-to-chat)
  cv: "Ryan-Chandra-Kusuma-CV.pdf",
};

// Skills, grouped. Shown as plain text lines on the home page.
export const skillGroups = [
  { group: "Languages", items: "Python, SQL, PHP, Dart" },
  { group: "Processing", items: "PySpark, AWS Glue, Hadoop" },
  { group: "Storage", items: "Snowflake, MySQL, SQL Server" },
  { group: "Orchestration", items: "Apache Airflow, DAG factory, ECS tasks" },
  { group: "Cloud & infra", items: "AWS, Cloudera, Terraform, Docker, Kubernetes, Jenkins" },
  { group: "Backend", items: "FastAPI, Laravel, Flutter" },
];

// Experience, any order (the page sorts newest first).
// Dates are "YYYY-MM"; use `end: null` for a current role (shown as "Present").
export const jobs = [
  {
    // kind: "break" gives the career break its own look.
    kind: "break",
    company: "Career break",
    role: "Family caregiving",
    start: "2026-06",
    end: null,
    metric: "available now",
    points: ["Family caregiving. Now available for full-time roles."],
  },
  {
    company: "PwC Indonesia",
    role: "Senior Associate, Risk Assurance (Data Engineer)",
    location: "Jakarta · onsite",
    start: "2025-09",
    end: "2026-06",
    metric: "Data Anomaly Detector",
    points: [
      "Built and ran the daily ETL behind a bank's anomaly reports: ~20 irregular-transaction use cases across thousands of business units, ready by 7 a.m. PySpark on Cloudera turns raw staging tables in Hive into use-case tables, which are loaded into SQL Server for the reporting web app and Tableau dashboards.",
      "Stopped reports from silently going missing when source data arrived late: a date is processed only once its source data has landed, and freshness checks flag any date with no output, so report users were told in advance and the date was re-run once the data arrived.",
      "Removed duplicated records caused by many-to-many joins on the GL key. The descriptive tables (GL, address, branch) are first inner-joined into one lookup, then transactions are left-joined onto it last, so no transaction is dropped or counted twice. Report users stopped double-checking the numbers.",
      "Made data retrieval 40% faster: during a production-readiness review I found the extraction filters used a non-partition date column, forcing full table scans, and switched them to the Hive partition column so Spark only reads the partitions it needs.",
      "Built a metadata-driven orchestrator because Cloudera Workbench lets a job wait for only one prerequisite. Finished tasks record their data date in a partitioned metadata table, and a downstream job starts only when all of its prerequisites for that date are done. Upserts into HDFS keep reruns idempotent, and backfills run by data date.",
      "Added LLM-generated summaries to every anomaly use case by building a FastAPI service that calls an enterprise LLM API asynchronously and polls for the results.",
      "Technical lead of a 6-engineer ETL workstream across 2 major production releases. For the last one (5 new business cases, ~10 backfill pipelines) on a shared cluster with fixed capacity, I ran 2–3 backfills at a time, benchmarked each pipeline, and built a timeline from the bank's priorities. Every backfill finished on or ahead of it.",
      "Reported deployment progress, errors and trade-offs directly to Partners, Directors and the bank's stakeholders, and handed the pipeline over to the client's team, who kept running it from my documentation.",
    ],
    stack: ["Python", "PySpark", "SQL", "Hive", "HDFS", "SQL Server", "Cloudera Workbench", "FastAPI", "Enterprise LLM API", "Tableau"],
    link: { href: "case-studies/anomaly-detection/", label: "design doc" },
  },
  {
    company: "Philip Morris International",
    role: "Data Engineer",
    location: "Jakarta · onsite",
    start: "2024-03",
    end: "2025-08",
    metric: "Data Pipeline Migration",
    points: [
      "Owned the redesign of a daily ~150 GB, 300+ table extraction from 6 MySQL databases into Snowflake. The legacy version ran every table in one self-invoking Lambda chain, so one failed table failed every table after it. I replaced it with isolated per-table Glue jobs started by a dispatcher and capped at 10 connections per database, with PK-keyed upserts in one transaction so reruns never duplicate rows. The run also fell from 7 hours to 3–4 hours at no added compute cost.",
      "Made extraction failures visible and cheap to fix: each table writes a schema JSON as a completion marker, Airflow sensors wait for it with hourly retries, and the team gets an email and a phone alert around 5 a.m. if a table is still missing. A failed table is re-extracted on its own by listing it in a config, instead of re-running all 300+.",
      "Brought 5 markets, including Indonesia, the Philippines and Jordan, onto a new regional platform. Their legacy Matillion pipeline had gone unmaintained and silently stopped delivering for 6 months. I built a cross-account AWS Glue → S3 pipeline where one hourly dispatcher extracts each market at 7 a.m. its local time, so adding a market is one config entry. Agreed a pipe-separated, quote-all CSV format with the regional manager, wrote in chunks to avoid out-of-memory errors, and made reruns overwrite instead of append.",
      "Made every daily and weekly reconciliation (SQL Server source vs Snowflake, ~50 tables, results emailed to the team) independently traceable by splitting one monolithic FastAPI process into separate Airflow (AWS MWAA) tasks on ECS, generated by a DAG factory and shipped through Jenkins CI/CD with unit tests and SonarQube gates.",
      "Co-designed a star schema remodel of a core business domain in Snowflake in a team of 4, replacing legacy tables with fact and dimension tables that every new use case could reuse, and worked on the stored-procedure ELT layers that turn staging data into Power BI-ready tables.",
      "Built CI/CD for the extraction pipeline that packages its Python libraries into .whl files on S3 for AWS Glue, and moved every environment's job parameters into Terraform instead of manual edits.",
      "Kept 30+ production pipelines (Airflow, Snowflake, AWS) healthy on a rotating daily monitoring shift, triaging failures through Kibana logs, adding up to 3 automatic retries (each with a fresh connection) for intermittent errors, and permanently fixing recurring ones.",
      "Proposed a new release workflow for the ~12-person data team, which was adopted: branches created from Jira tickets and deleted on merge (replacing 100+ stale personal branches), cherry-pick releases so QA-passed work ships even when another feature fails, and a hotfix path from production.",
    ],
    stack: ["Python", "SQL", "AWS (Glue, Lambda, S3, ECS, MWAA)", "Apache Airflow", "Snowflake", "Terraform", "Docker", "FastAPI", "Jenkins", "SonarQube", "Kibana"],
    link: { href: "case-studies/elt-pipeline/", label: "design doc" },
  },
  {
    company: "Nusanet",
    role: "Freelance Software Engineer",
    location: "Remote",
    start: "2023-03",
    end: "2024-01",
    metric: "Warehouse ERP",
    points: [
      "Shipped a Laravel ERP to production covering billing, inventory, inter-warehouse QC, and user and customer management.",
      "Automated deployments with GitHub Actions CI/CD to Ubuntu/Nginx and added Prometheus monitoring (logs, CPU, memory).",
    ],
    stack: ["PHP", "Laravel", "MySQL", "GitHub Actions", "Ubuntu", "Nginx", "Prometheus"],
    link: { href: "projects/warehouse-management/", label: "project" },
  },
  {
    company: "PT. Suitmedia Kreasi Indonesia",
    role: "Software Engineer",
    location: "Remote",
    start: "2022-09",
    end: "2023-01",
    metric: "E-commerce API & CMS",
    points: ["E-commerce API and CMS integration in PHP/Laravel/MySQL within an existing agency codebase."],
  },
  {
    company: "PT. Inaugurasi Pelangi Nusantara",
    role: "Software Engineer (part-time)",
    location: "Remote",
    start: "2022-01",
    end: "2023-01",
    metric: "ERP System",
    points: [
      "Cut feature development time by 25% by restructuring Laravel APIs with the repository pattern.",
      "Delivered an app end to end, from API contracts designed off Figma mockups to Laravel backend and Flutter web and mobile integration, reporting directly to the CEO.",
    ],
    stack: ["PHP", "Laravel", "Flutter", "Figma"],
  },
];

export const credentials = [
  { name: "S1 Teknik Informatika", org: "Universitas Kristen Petra", note: "GPA 3.34" },
  { name: "Architecting on AWS", org: "Dicoding" },
  { name: "AWS Cloud Practitioner", org: "Dicoding" },
  { name: "Dasar DevOps", org: "Dicoding" },
  { name: "Dasar SQL", org: "Dicoding" },
];
