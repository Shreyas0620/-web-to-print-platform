-- Digital Heroes Web-to-Print Platform
-- Migration 0003: Seed Data (Divisions, Products, Materials, Pricing Rules, Templates, Gallery, Settings)

-- Business Settings
INSERT INTO public.business_settings (setting_key, setting_value)
VALUES
  ('currency_config', '{"code": "INR", "symbol": "₹", "locale": "en-IN"}'::jsonb),
  ('tax_config', '{"label": "GST / VAT", "rate": 0.18, "inclusive_display": true}'::jsonb),
  ('volume_discount_tiers', '[
    {"min_quantity": 1, "max_quantity": 49, "discount_percent": 0},
    {"min_quantity": 50, "max_quantity": 99, "discount_percent": 5},
    {"min_quantity": 100, "max_quantity": 249, "discount_percent": 10},
    {"min_quantity": 250, "max_quantity": 499, "discount_percent": 15},
    {"min_quantity": 500, "max_quantity": null, "discount_percent": 20}
  ]'::jsonb)
ON CONFLICT (setting_key) DO NOTHING;

-- 6 Product Divisions
INSERT INTO public.divisions (id, name, slug, short_tagline, description, image_url, sort_order)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'Labels & Stickers',
    'labels-stickers',
    'Die-cut vinyl, waterproof rolls, and industrial asset decals.',
    'Precision-cut adhesive labels and stickers engineered for packaging, equipment branding, and outdoor durability with custom bleed and matte/gloss lamination.',
    'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?auto=format&fit=crop&w=900&q=80',
    1
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Race & Event Numbers',
    'race-event-numbers',
    'Tyvek bibs, variable-data numbering, and weather-proof event tags.',
    'Tear-resistant marathon bibs and event numbers with automated CSV variable-data merge, shrink-to-fit typography, and sponsor logo placement.',
    'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=900&q=80',
    2
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'MTB Boards',
    'mtb-boards',
    'High-impact trail number plates for downhill and enduro racing.',
    'Flexible, mud-shedding mountain bike handlebar number boards with pre-punched zip-tie slots, custom rider numbers, and team graphics.',
    'https://images.unsplash.com/photo-1544191696-102dbdaeeaa0?auto=format&fit=crop&w=900&q=80',
    3
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'Stamps',
    'stamps',
    'Self-inking, pre-inked, and heavy-duty industrial rubber stamps.',
    'Crisp laser-engraved rubber dies mounted in ergonomic self-inking housings or traditional hardwood handles for office, packaging, and warehouse marking.',
    'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=900&q=80',
    4
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'Trophies',
    'trophies',
    'Custom acrylic, anodized aluminum, and timber awards.',
    'Bespoke trophies and podium plaques combining UV flatbed printing, precision laser engraving, and weighted hardwood or stone bases.',
    'https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?auto=format&fit=crop&w=900&q=80',
    5
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    'Laser-Cut Work',
    'laser-cut-work',
    'Architectural acrylic, birch ply, and stainless steel stencil fabrication.',
    'High-tolerance CO2 and fiber laser cutting for signage, industrial stencils, custom jigs, and architectural lettering.',
    'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80',
    6
  )
ON CONFLICT (slug) DO NOTHING;

-- 12 Sample Products (2 per division)
INSERT INTO public.products (
  id, division_id, name, slug, description, images, base_price, setup_fee,
  min_width_mm, max_width_mm, min_height_mm, max_height_mm,
  default_width_mm, default_height_mm, min_quantity, max_quantity,
  bleed_mm, safe_margin_mm, print_dpi, finishing_options, config_schema, supports_variable_data
)
VALUES
  -- Labels & Stickers
  (
    '22222222-2222-4222-8222-222222222101',
    '11111111-1111-4111-8111-111111111101',
    'Custom Die-Cut Vinyl Stickers',
    'custom-die-cut-vinyl-stickers',
    'Weatherproof outdoor-grade vinyl stickers contour-cut to your exact artwork with UV-protective lamination.',
    '["https://images.unsplash.com/photo-1611532736597-de2d4265fba3?auto=format&fit=crop&w=900&q=80"]'::jsonb,
    180.00, 150.00, 25, 450, 25, 450, 80, 80, 10, 10000, 3.0, 4.0, 300,
    '[{"code":"matte_lam","label":"Matte UV Lamination","ratePerUnit":2.5},{"code":"gloss_lam","label":"Gloss UV Lamination","ratePerUnit":2.0},{"code":"kiss_cut_sheet","label":"Kiss-Cut on Sheets","ratePerUnit":1.5}]'::jsonb,
    '{"fields":["width","height","material","orientation","finishing","quantity"]}'::jsonb,
    FALSE
  ),
  (
    '22222222-2222-4222-8222-222222222102',
    '11111111-1111-4111-8111-111111111101',
    'Industrial Roll Labels',
    'industrial-roll-labels',
    'High-opacity BOPP and metallic polyester roll labels engineered for bottles, cartons, and chemical containers.',
    '["https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=900&q=80"]'::jsonb,
    250.00, 200.00, 20, 300, 20, 300, 100, 60, 50, 25000, 2.5, 3.5, 300,
    '[{"code":"matte_varnish","label":"Matte Protective Varnish","ratePerUnit":1.2},{"code":"high_tack","label":"High-Tack Freezer Adhesive","ratePerUnit":1.8}]'::jsonb,
    '{"fields":["width","height","material","orientation","finishing","quantity"]}'::jsonb,
    FALSE
  ),
  -- Race & Event Numbers
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111102',
    'Tyvek Marathon Race Bibs',
    'tyvek-marathon-race-bibs',
    'Waterproof, tear-proof DuPont Tyvek running bibs with CSV variable-data numbering, runner names, and corner pinholes.',
    '["https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=900&q=80"]'::jsonb,
    300.00, 250.00, 140, 260, 100, 220, 210, 150, 10, 20000, 3.0, 6.0, 300,
    '[{"code":"corner_eyelets","label":"4-Corner Reinforced Pinholes","ratePerUnit":1.5},{"code":"tear_tab","label":"Bottom Perforated Gear Check Tab","ratePerUnit":3.0}]'::jsonb,
    '{"fields":["width","height","material","finishing","quantity","csv_variable_data"]}'::jsonb,
    TRUE
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111102',
    'Triathlon & Cycling Frame Stickers',
    'triathlon-cycling-frame-stickers',
    'Wrap-around seatpost and helmet number sets with variable-data athlete codes and low-residue adhesive.',
    '["https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=900&q=80"]'::jsonb,
    220.00, 180.00, 50, 200, 30, 120, 140, 50, 10, 10000, 2.0, 4.0, 300,
    '[{"code":"uv_shield","label":"Sweat & UV Over-Laminate","ratePerUnit":2.0}]'::jsonb,
    '{"fields":["width","height","material","finishing","quantity","csv_variable_data"]}'::jsonb,
    TRUE
  ),
  -- MTB Boards
  (
    '22222222-2222-4222-8222-222222222301',
    '11111111-1111-4111-8111-111111111103',
    'Enduro Pro MTB Handlebar Plate',
    'enduro-pro-mtb-handlebar-plate',
    'Flexible 0.8mm polypropylene downhill & enduro number board with cable-routing notches and variable rider numbers.',
    '["https://images.unsplash.com/photo-1544191696-102dbdaeeaa0?auto=format&fit=crop&w=900&q=80"]'::jsonb,
    350.00, 250.00, 150, 240, 140, 230, 195, 180, 5, 5000, 3.0, 8.0, 300,
    '[{"code":"zip_ties","label":"Include 4 Heavy-Duty Zip Ties","ratePerUnit":4.0},{"code":"anti_glare","label":"Anti-Glare Mud-Shedding Matte Coat","ratePerUnit":5.0}]'::jsonb,
    '{"fields":["width","height","material","finishing","quantity","csv_variable_data"]}'::jsonb,
    TRUE
  ),
  (
    '22222222-2222-4222-8222-222222222302',
    '11111111-1111-4111-8111-111111111103',
    'XC Marathon Curved Number Board',
    'xc-marathon-curved-number-board',
    'Lightweight curved cross-country MTB plate with sponsor header zone and high-contrast category badge.',
    '["https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&w=900&q=80"]'::jsonb,
    290.00, 200.00, 140, 220, 130, 210, 180, 165, 5, 5000, 3.0, 7.0, 300,
    '[{"code":"zip_ties","label":"Include 4 Heavy-Duty Zip Ties","ratePerUnit":4.0}]'::jsonb,
    '{"fields":["width","height","material","finishing","quantity","csv_variable_data"]}'::jsonb,
    TRUE
  ),
  -- Stamps
  (
    '22222222-2222-4222-8222-222222222401',
    '11111111-1111-4111-8111-111111111104',
    'Precision Self-Inking Office Stamp',
    'precision-self-inking-office-stamp',
    '600 DPI laser-engraved rubber die in a Trodat-class self-inking mechanism rated for 10,000+ crisp impressions.',
    '["https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=900&q=80"]'::jsonb,
    450.00, 100.00, 20, 90, 15, 65, 58, 22, 1, 500, 1.0, 2.0, 600,
    '[{"code":"black_ink","label":"Black Archival Ink Cartridge","ratePerUnit":0},{"code":"navy_ink","label":"Midnight Navy Ink Cartridge","ratePerUnit":30.0},{"code":"red_ink","label":"Signal Red Ink Cartridge","ratePerUnit":30.0}]'::jsonb,
    '{"fields":["width","height","material","finishing","quantity"]}'::jsonb,
    FALSE
  ),
  (
    '22222222-2222-4222-8222-222222222402',
    '11111111-1111-4111-8111-111111111104',
    'Heavy-Duty Packaging Rocker Stamp',
    'heavy-duty-packaging-rocker-stamp',
    'Oversized curved hardwood rocker stamp for kraft boxes, coffee bags, and textile branding.',
    '["https://images.unsplash.com/photo-1607344645866-009c320b63e0?auto=format&fit=crop&w=900&q=80"]'::jsonb,
    750.00, 150.00, 60, 200, 40, 140, 120, 80, 1, 200, 2.0, 4.0, 600,
    '[{"code":"industrial_pad","label":"Include Large Solvent Ink Pad","ratePerUnit":180.0}]'::jsonb,
    '{"fields":["width","height","material","finishing","quantity"]}'::jsonb,
    FALSE
  ),
  -- Trophies
  (
    '22222222-2222-4222-8222-222222222501',
    '11111111-1111-4111-8111-111111111105',
    'Monolith Cast Acrylic & Walnut Trophy',
    'monolith-cast-acrylic-walnut-trophy',
    '15mm crystal-clear cast acrylic monolith with full-color UV reverse print and weighted oiled walnut base.',
    '["https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?auto=format&fit=crop&w=900&q=80"]'::jsonb,
    850.00, 200.00, 80, 220, 120, 320, 120, 200, 1, 500, 2.0, 8.0, 300,
    '[{"code":"brass_plate","label":"Engraved Brushed Brass Base Plate","ratePerUnit":95.0},{"code":"velvet_box","label":"Presentation Gift Box","ratePerUnit":140.0}]'::jsonb,
    '{"fields":["width","height","material","finishing","quantity"]}'::jsonb,
    FALSE
  ),
  (
    '22222222-2222-4222-8222-222222222502',
    '11111111-1111-4111-8111-111111111105',
    'Anodized Alloy Podium Plaque',
    'anodized-alloy-podium-plaque',
    'CNC-chamfered 6mm anodized aluminum award with deep fiber-laser engraving and custom race category detailing.',
    '["https://images.unsplash.com/photo-1578269174936-2709b6aeb913?auto=format&fit=crop&w=900&q=80"]'::jsonb,
    950.00, 250.00, 100, 250, 120, 300, 150, 210, 1, 500, 2.0, 10.0, 300,
    '[{"code":"standoff_mount","label":"Brushed Steel Desk Standoffs","ratePerUnit":110.0}]'::jsonb,
    '{"fields":["width","height","material","finishing","quantity"]}'::jsonb,
    FALSE
  ),
  -- Laser-Cut Work
  (
    '22222222-2222-4222-8222-222222222601',
    '11111111-1111-4111-8111-111111111106',
    'Precision Laser-Cut Acrylic Signage',
    'precision-laser-cut-acrylic-signage',
    'Flame-polished cast acrylic lettering and architectural plaques cut to 0.1mm kerf tolerance.',
    '["https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80"]'::jsonb,
    500.00, 250.00, 50, 900, 50, 600, 300, 150, 1, 1000, 1.0, 5.0, 300,
    '[{"code":"3m_backing","label":"3M VHB Industrial Tape Backing","ratePerUnit":45.0},{"code":"standoffs","label":"4-Point Anodized Wall Standoffs","ratePerUnit":160.0}]'::jsonb,
    '{"fields":["width","height","material","finishing","quantity"]}'::jsonb,
    FALSE
  ),
  (
    '22222222-2222-4222-8222-222222222602',
    '11111111-1111-4111-8111-111111111106',
    'Industrial Mylar & Steel Stencils',
    'industrial-mylar-steel-stencils',
    'Reusable laser-cut warehouse marking stencils in 0.5mm Mylar or 1.2mm brushed stainless steel.',
    '["https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=900&q=80"]'::jsonb,
    400.00, 200.00, 80, 900, 80, 600, 250, 250, 1, 500, 0.5, 8.0, 300,
    '[{"code":"deburr","label":"Precision Edge Deburring","ratePerUnit":35.0}]'::jsonb,
    '{"fields":["width","height","material","finishing","quantity"]}'::jsonb,
    FALSE
  )
ON CONFLICT (slug) DO NOTHING;

-- Product Materials
INSERT INTO public.product_materials (product_id, name, code, description, rate_per_sq_cm, thickness_mm, finish_type, sort_order)
VALUES
  ('22222222-2222-4222-8222-222222222101', 'White Cast Vinyl (7-Year)', 'white-vinyl', 'Flexible waterproof PVC vinyl', 0.14, 0.10, 'Satin', 1),
  ('22222222-2222-4222-8222-222222222101', 'Clear Optical Vinyl', 'clear-vinyl', 'Crystal clear PET/vinyl with white ink underbase', 0.18, 0.10, 'Gloss', 2),
  ('22222222-2222-4222-8222-222222222101', 'Brushed Silver Metallic', 'brushed-silver', 'Industrial metallic polyester film', 0.22, 0.12, 'Brushed', 3),
  ('22222222-2222-4222-8222-222222222102', 'Matte White BOPP', 'matte-bopp', 'Oil and moisture resistant polypropylene', 0.10, 0.08, 'Matte', 1),
  ('22222222-2222-4222-8222-222222222102', 'Silver Chrome BOPP', 'chrome-bopp', 'Mirror metallic roll stock', 0.15, 0.08, 'Metallic', 2),

  ('22222222-2222-4222-8222-222222222201', 'DuPont Tyvek 1073D (75gsm)', 'tyvek-75', 'Tear-proof breathable synthetic paper', 0.06, 0.18, 'Matte', 1),
  ('22222222-2222-4222-8222-222222222201', 'Heavy Tyvek 1082D (105gsm)', 'tyvek-105', 'Ultra-endurance ultra-marathon grade', 0.09, 0.24, 'Matte', 2),
  ('22222222-2222-4222-8222-222222222202', 'Removable 3M Race Vinyl', '3m-race-vinyl', 'Clean-release frame adhesive', 0.12, 0.10, 'Satin', 1),

  ('22222222-2222-4222-8222-222222222301', '0.8mm Polypropylene Flex', 'pp-08', 'Impact-resistant flexible MTB plate', 0.15, 0.80, 'Satin', 1),
  ('22222222-2222-4222-8222-222222222301', '1.2mm High-Impact ABS', 'abs-12', 'Rigid downhill race plate', 0.21, 1.20, 'Matte', 2),
  ('22222222-2222-4222-8222-222222222302', '0.6mm Lightweight Poly', 'pp-06', 'Featherweight XC plate', 0.12, 0.60, 'Matte', 1),

  ('22222222-2222-4222-8222-222222222401', 'Laser-Engraved Grey Rubber', 'grey-rubber', 'Odorless 2.3mm industrial stamp rubber', 0.45, 2.30, 'Matte', 1),
  ('22222222-2222-4222-8222-222222222402', 'Deep-Cut Solvent Rubber', 'solvent-rubber', 'Solvent-ink compatible elastomer', 0.55, 3.00, 'Matte', 1),

  ('22222222-2222-4222-8222-222222222501', '15mm Cast Clear Acrylic', 'acrylic-15', 'Optical grade Perspex block', 0.65, 15.0, 'Polished', 1),
  ('22222222-2222-4222-8222-222222222501', '15mm Smoked Bronze Acrylic', 'acrylic-bronze', 'Architectural tinted cast acrylic', 0.78, 15.0, 'Polished', 2),
  ('22222222-2222-4222-8222-222222222502', '6mm Anodized Midnight Alloy', 'alloy-6', 'Bead-blasted anodized 6061 aluminum', 0.90, 6.0, 'Anodized', 1),

  ('22222222-2222-4222-8222-222222222601', '5mm Matte Black Cast Acrylic', 'acrylic-5-black', 'Satin anti-glare cast acrylic', 0.35, 5.0, 'Matte', 1),
  ('22222222-2222-4222-8222-222222222601', '6mm Baltic Birch Plywood', 'birch-6', 'Architectural laser-grade hardwood ply', 0.25, 6.0, 'Natural', 2),
  ('22222222-2222-4222-8222-222222222602', '0.5mm Milky Mylar', 'mylar-05', 'Flexible solvent-safe stencil sheet', 0.20, 0.50, 'Matte', 1),
  ('22222222-2222-4222-8222-222222222602', '1.2mm 304 Stainless Steel', 'ss-304', 'Fiber-laser cut industrial stencil', 0.85, 1.20, 'Brushed', 2)
ON CONFLICT (product_id, code) DO NOTHING;

-- Sample Templates
INSERT INTO public.product_templates (id, product_id, name, description, width_mm, height_mm, canvas_json, placeholder_rules)
VALUES
  (
    '33333333-3333-4333-8333-333333333101',
    '22222222-2222-4222-8222-222222222201',
    'City Marathon Bib — Classic',
    'High-contrast bib layout with {{bib_number}}, {{name}}, and {{category}} placeholders.',
    210, 150,
    '{
      "version": "6.0.0",
      "background": "#FFFFFF",
      "objects": [
        {"type": "rect", "left": 0, "top": 0, "width": 595, "height": 90, "fill": "#17251F", "selectable": true},
        {"type": "textbox", "left": 40, "top": 24, "width": 515, "text": "DIGITAL HEROES CITY RUN", "fontSize": 26, "fontFamily": "Space Grotesk", "fontWeight": "bold", "fill": "#F7F6F2", "textAlign": "center"},
        {"type": "textbox", "left": 40, "top": 120, "width": 515, "text": "{{bib_number}}", "fontSize": 110, "fontFamily": "Space Grotesk", "fontWeight": "bold", "fill": "#101B19", "textAlign": "center", "dataField": "bib_number", "minFontSize": 48, "maxFontSize": 120},
        {"type": "textbox", "left": 40, "top": 265, "width": 515, "text": "{{name}}", "fontSize": 32, "fontFamily": "Inter", "fontWeight": "600", "fill": "#658B73", "textAlign": "center", "dataField": "name", "minFontSize": 16, "maxFontSize": 36},
        {"type": "textbox", "left": 40, "top": 320, "width": 515, "text": "{{category}}", "fontSize": 18, "fontFamily": "Inter", "fontWeight": "700", "fill": "#C78952", "textAlign": "center", "dataField": "category", "minFontSize": 12, "maxFontSize": 22}
      ]
    }'::jsonb,
    '[{"field":"bib_number","minFontSize":48,"maxFontSize":120,"shrinkToFit":true},{"field":"name","minFontSize":16,"maxFontSize":36,"shrinkToFit":true},{"field":"category","minFontSize":12,"maxFontSize":22,"shrinkToFit":true}]'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333102',
    '22222222-2222-4222-8222-222222222101',
    'Industrial Brand Seal',
    'Clean circular/square badge layout for product packaging.',
    80, 80,
    '{
      "version": "6.0.0",
      "background": "#F7F6F2",
      "objects": [
        {"type": "rect", "left": 24, "top": 24, "width": 252, "height": 252, "fill": "transparent", "stroke": "#17251F", "strokeWidth": 6},
        {"type": "textbox", "left": 40, "top": 100, "width": 220, "text": "CRAFTED\nBATCH 01", "fontSize": 28, "fontFamily": "Space Grotesk", "fontWeight": "bold", "fill": "#17251F", "textAlign": "center"},
        {"type": "textbox", "left": 40, "top": 185, "width": 220, "text": "EST. 2026", "fontSize": 14, "fontFamily": "Inter", "fill": "#C78952", "textAlign": "center"}
      ]
    }'::jsonb,
    '[]'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

-- Sample Gallery Items
INSERT INTO public.gallery_items (division_id, title, slug, summary, description, image_url, specs, is_featured)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'Roastery Batch Die-Cut Labels',
    'roastery-batch-die-cut-labels',
    'Matte laminated BOPP labels for specialty coffee tins.',
    'Produced 5,000 waterproof matte-laminated labels with crisp micro-typography and 3mm bleed on high-tack adhesive.',
    'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?auto=format&fit=crop&w=900&q=80',
    '{"Dimensions":"80 × 110 mm","Material":"Matte White BOPP","Finish":"Matte UV Lamination","Run Size":"5,000 units"}'::jsonb,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Western Ghats Ultra 100K Bibs',
    'western-ghats-ultra-bibs',
    'Variable-data Tyvek bibs merged from 1,400-runner CSV.',
    'Automated CSV variable-data merge generated 1,400 individual print-ready PDFs with shrink-to-fit runner names and emergency contacts.',
    'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=900&q=80',
    '{"Dimensions":"210 × 150 mm","Material":"Tyvek 1082D","Merge Engine":"1,400 CSV Rows","Finishing":"4-Corner Eyelets"}'::jsonb,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Enduro Nationals Handlebar Plates',
    'enduro-nationals-handlebar-plates',
    '0.8mm flexible polypropylene plates with mud-shedding coat.',
    'High-impact MTB number boards engineered for wet trail conditions with pre-cut zip-tie slots and bold category color coding.',
    'https://images.unsplash.com/photo-1544191696-102dbdaeeaa0?auto=format&fit=crop&w=900&q=80',
    '{"Dimensions":"195 × 180 mm","Material":"0.8mm Polypropylene","Finish":"Anti-Glare Matte","Run Size":"450 plates"}'::jsonb,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'Design Guild Monolith Awards',
    'design-guild-monolith-awards',
    '15mm cast acrylic trophies on oiled walnut bases.',
    'Reverse UV-printed optical acrylic blocks paired with CNC-milled walnut bases and engraved brushed brass plates.',
    'https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?auto=format&fit=crop&w=900&q=80',
    '{"Dimensions":"120 × 200 mm","Material":"15mm Cast Acrylic","Base":"Oiled Walnut + Brass","Quantity":"36 trophies"}'::jsonb,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'Artisan Kraft Packaging Stamps',
    'artisan-kraft-packaging-stamps',
    'Oversized 600 DPI laser-engraved rocker stamps.',
    'Deep-cut solvent-resistant rubber dies mounted on curved hardwood blocks for corrugated carton branding.',
    'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=900&q=80',
    '{"Dimensions":"120 × 80 mm","Material":"Solvent Rubber","Resolution":"600 DPI Laser","Quantity":"12 stamps"}'::jsonb,
    FALSE
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    'Warehouse Steel Stencil System',
    'warehouse-steel-stencil-system',
    'Fiber-laser cut 304 stainless steel floor stencils.',
    'Precision deburred stainless steel stencils built for heavy-duty industrial floor and crate marking.',
    'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80',
    '{"Dimensions":"400 × 300 mm","Material":"1.2mm 304 Stainless","Tolerance":"±0.1 mm","Quantity":"24 stencils"}'::jsonb,
    FALSE
  )
ON CONFLICT (slug) DO NOTHING;
