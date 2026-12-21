-- KAVESO public directory: versioned, repeat-safe setup and curated starter records.
-- Public listings are independent reference data, not KAVESO members or endorsements.
-- This migration is safe to apply when the public_directory table already exists.

-- KAVESO public company directory starter migration
-- Run once in Supabase SQL Editor. These are public listings, not KAVESO members.
create table if not exists public.public_directory (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  industry text not null,
  country text not null,
  city text,
  description text,
  website text,
  source_url text not null unique,
  source_label text not null default 'Official company website',
  tags text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists public_directory_name_idx on public.public_directory using gin (to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(description,'') || ' ' || coalesce(industry,'') || ' ' || coalesce(country,'')));
create index if not exists public_directory_industry_idx on public.public_directory(industry);
create index if not exists public_directory_country_idx on public.public_directory(country);
alter table public.public_directory enable row level security;
drop policy if exists "Public can view active public directory" on public.public_directory;
create policy "Public can view active public directory" on public.public_directory
  for select to anon, authenticated using (is_active = true);
-- Public directory entries are read-only reference listings, not user-submitted records.
grant select on public.public_directory to anon, authenticated;
revoke insert, update, delete, truncate, references, trigger
  on public.public_directory from anon, authenticated;

insert into public.public_directory
(name,industry,country,city,description,website,source_url,tags)
values
('Microsoft','Technology','United States','Redmond','Software, cloud computing, AI and enterprise technology.','https://www.microsoft.com','https://www.microsoft.com',array['Software','Cloud','AI','Enterprise']),
('Samsung Electronics','Technology','South Korea','Suwon','Consumer electronics, semiconductors and connected technology.','https://www.samsung.com','https://www.samsung.com',array['Electronics','Semiconductors','Devices']),
('Siemens','Manufacturing','Germany','Munich','Industrial technology, automation, infrastructure and digital industries.','https://www.siemens.com','https://www.siemens.com',array['Automation','Engineering','Industrial']),
('Toyota Motor Corporation','Manufacturing','Japan','Toyota City','Automotive manufacturing, mobility and vehicle technologies.','https://global.toyota','https://global.toyota',array['Automotive','Vehicles','Mobility']),
('Schneider Electric','Energy','France','Rueil-Malmaison','Energy management, electrical equipment and industrial automation.','https://www.se.com','https://www.se.com',array['Energy Management','Electrical','Automation']),
('Saudi Aramco','Energy','Saudi Arabia','Dhahran','Integrated energy and chemicals company.','https://www.aramco.com','https://www.aramco.com',array['Oil','Gas','Chemicals','Energy']),
('Eni','Energy','Italy','Rome','Energy company active across energy, resources and transition technologies.','https://www.eni.com','https://www.eni.com',array['Energy','Oil','Gas','Renewables']),
('Maersk','Logistics','Denmark','Copenhagen','Integrated container logistics, shipping and supply-chain services.','https://www.maersk.com','https://www.maersk.com',array['Shipping','Freight','Supply Chain']),
('DHL Group','Logistics','Germany','Bonn','International express, freight, parcel and logistics services.','https://www.dhl.com','https://www.dhl.com',array['Courier','Freight','Warehousing']),
('Nestlé','Agriculture','Switzerland','Vevey','Food and beverage products and nutrition businesses.','https://www.nestle.com','https://www.nestle.com',array['Food','Beverages','Nutrition']),
('Unilever','Manufacturing','United Kingdom','London','Consumer goods across personal care, home care and food categories.','https://www.unilever.com','https://www.unilever.com',array['Consumer Goods','Personal Care','Food']),
('AstraZeneca','Healthcare','United Kingdom','Cambridge','Biopharmaceutical research, development and medicines.','https://www.astrazeneca.com','https://www.astrazeneca.com',array['Pharmaceuticals','Biotechnology','Medicines']),
('Novartis','Healthcare','Switzerland','Basel','Innovative medicines and pharmaceutical research.','https://www.novartis.com','https://www.novartis.com',array['Pharmaceuticals','Medicines','Research']),
('Caterpillar','Manufacturing','United States','Irving','Construction and mining equipment, engines and industrial services.','https://www.caterpillar.com','https://www.caterpillar.com',array['Heavy Equipment','Mining','Construction']),
('Tata Consultancy Services','Technology','India','Mumbai','IT services, consulting and business solutions.','https://www.tcs.com','https://www.tcs.com',array['IT Services','Consulting','Digital']),
('Alibaba Group','Technology','China','Hangzhou','Technology and digital commerce businesses.','https://www.alibabagroup.com','https://www.alibabagroup.com',array['E-commerce','Cloud','Digital Commerce']),
('Vale','Manufacturing','Brazil','Rio de Janeiro','Mining and production of iron ore, nickel and other resources.','https://www.vale.com','https://www.vale.com',array['Mining','Metals','Raw Materials']),
('JBS','Agriculture','Brazil','São Paulo','Food company operating across meat and food production chains.','https://www.jbs.com.br','https://www.jbs.com.br',array['Food Production','Protein','Agribusiness']),
('Emirates','Logistics','United Arab Emirates','Dubai','International airline and air cargo connectivity.','https://www.emirates.com','https://www.emirates.com',array['Aviation','Cargo','Transport']),
('Iberdrola','Energy','Spain','Bilbao','Electricity utility and renewable energy company.','https://www.iberdrola.com','https://www.iberdrola.com',array['Renewable Energy','Electricity','Wind']),
('ABB','Manufacturing','Switzerland','Zurich','Electrification and automation technologies for industry and infrastructure.','https://global.abb','https://global.abb',array['Electrification','Robotics','Automation']),
('Hitachi','Technology','Japan','Tokyo','Digital systems, industrial technologies and infrastructure solutions.','https://www.hitachi.com','https://www.hitachi.com',array['Digital','Infrastructure','Industrial']),
('Bayer','Healthcare','Germany','Leverkusen','Life sciences businesses in healthcare and agriculture.','https://www.bayer.com','https://www.bayer.com',array['Life Sciences','Pharmaceuticals','Crop Science']),
('DP World','Logistics','United Arab Emirates','Dubai','Ports, terminals, logistics and global supply-chain solutions.','https://www.dpworld.com','https://www.dpworld.com',array['Ports','Shipping','Supply Chain'])
on conflict (source_url) do update set
  name=excluded.name, industry=excluded.industry, country=excluded.country,
  city=excluded.city, description=excluded.description, website=excluded.website,
  tags=excluded.tags, is_active=true, updated_at=now();
