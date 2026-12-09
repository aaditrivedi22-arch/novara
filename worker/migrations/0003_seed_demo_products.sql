-- Seed demo categories
INSERT OR IGNORE INTO categories (id, slug, name, description) VALUES
  ('cat-clothing', 'clothing', 'Clothing', 'Essentials, tailoring and outerwear.'),
  ('cat-footwear', 'footwear', 'Footwear', 'Sneakers and refined shoes.'),
  ('cat-accessories', 'accessories', 'Accessories', 'Bags, watches and small goods.'),
  ('cat-home-living', 'home-living', 'Home & Living', 'Objects for a considered home.');

-- Seed 10 clearly labelled demo products
INSERT OR IGNORE INTO products (
  id, slug, name, brand, category_id, price, compare_at_price, currency, rating, review_count,
  in_stock, is_new, is_best_seller, is_sale, short_description, description, features, images,
  variants, tags, status, sku, stock_quantity, is_demo
) VALUES
('p-001','merino-crewneck-sweater','Merino Crewneck Sweater (Demo)','NOVARA','cat-clothing',128,168,'USD',4.7,124,1,0,1,0,
 'Ultra-soft merino wool crewneck for everyday wear.',
 'A refined everyday crewneck knit from 100% superfine merino wool. Breathable, temperature-regulating and naturally odor-resistant.',
 '["100% superfine merino wool","Ribbed cuffs and hem","Machine washable on gentle","Unisex fit"]',
 '[{"src":"https://picsum.photos/seed/merino-crew/900/1100","alt":"Merino crewneck sweater"}]',
 '[{"id":"v-s","name":"Size","value":"S","inStock":true,"stockQuantity":12},{"id":"v-m","name":"Size","value":"M","inStock":true,"stockQuantity":18},{"id":"v-l","name":"Size","value":"L","inStock":true,"stockQuantity":9},{"id":"v-xl","name":"Size","value":"XL","inStock":false,"stockQuantity":0}]',
 '["knitwear","merino","essentials"]','active','NV-MERINO-CREW-001',39,1),

('p-002','organic-cotton-tee','Organic Cotton Tee (Demo)','NOVARA','cat-clothing',42,NULL,'USD',4.5,312,1,1,0,0,
 'Heavyweight organic cotton t-shirt with a boxy fit.',
 'A substantial everyday tee cut from 220gsm organic cotton. Pre-shrunk, garment-dyed for a soft hand feel.',
 '["220gsm organic cotton","Boxy unisex fit","Garment dyed","Reinforced collar"]',
 '[{"src":"https://picsum.photos/seed/organic-tee/900/1100","alt":"Organic cotton tee"}]',
 '[{"id":"v-xs","name":"Size","value":"XS","inStock":true,"stockQuantity":20},{"id":"v-s","name":"Size","value":"S","inStock":true,"stockQuantity":25},{"id":"v-m","name":"Size","value":"M","inStock":true,"stockQuantity":30},{"id":"v-l","name":"Size","value":"L","inStock":true,"stockQuantity":15}]',
 '["tshirt","organic","essentials"]','active','NV-ORGANIC-TEE-002',90,1),

('p-003','tailored-linen-shirt','Tailored Linen Shirt (Demo)','NOVARA','cat-clothing',98,NULL,'USD',4.6,88,1,0,0,0,
 'Breathable European linen shirt, relaxed tailoring.',
 'Woven from European flax linen with a soft, breathable hand. Tailored with a gentle drape.',
 '["100% European flax linen","Mother-of-pearl buttons","Relaxed fit","Machine washable"]',
 '[{"src":"https://picsum.photos/seed/linen-shirt/900/1100","alt":"Tailored linen shirt"}]',
 '[{"id":"v-s","name":"Size","value":"S","inStock":true,"stockQuantity":10},{"id":"v-m","name":"Size","value":"M","inStock":true,"stockQuantity":14},{"id":"v-l","name":"Size","value":"L","inStock":true,"stockQuantity":8}]',
 '["linen","shirt","summer"]','active','NV-LINEN-SHIRT-003',32,1),

('p-004','wide-leg-trousers','Wide-Leg Trousers (Demo)','NOVARA','cat-clothing',118,148,'USD',4.4,67,1,0,0,1,
 'High-waisted wide-leg trousers in a soft twill.',
 'A high-waisted, wide-leg trouser with a clean front and side pockets.',
 '["Soft structured twill","High waist","Side pockets","Zip fly"]',
 '[{"src":"https://picsum.photos/seed/wide-trousers/900/1100","alt":"Wide-leg trousers"}]',
 '[{"id":"v-28","name":"Size","value":"28","inStock":true,"stockQuantity":6},{"id":"v-30","name":"Size","value":"30","inStock":true,"stockQuantity":10},{"id":"v-32","name":"Size","value":"32","inStock":true,"stockQuantity":7},{"id":"v-34","name":"Size","value":"34","inStock":false,"stockQuantity":0}]',
 '["trousers","tailoring"]','active','NV-WIDE-TROUSERS-004',23,1),

('p-005','leather-crossbody-bag','Leather Crossbody Bag (Demo)','NOVARA','cat-accessories',156,NULL,'USD',4.8,203,1,0,1,0,
 'Compact full-grain leather crossbody with adjustable strap.',
 'A compact everyday crossbody in vegetable-tanned full-grain leather.',
 '["Full-grain leather","Vegetable tanned","Suede lining","Adjustable strap"]',
 '[{"src":"https://picsum.photos/seed/leather-bag/900/1100","alt":"Leather crossbody bag"}]',
 '[]','["bag","leather","accessories"]','active','NV-LEATHER-BAG-005',27,1),

('p-006','minimalist-watch','Minimalist Watch (Demo)','NOVARA','cat-accessories',189,NULL,'USD',4.6,145,1,0,0,0,
 'Slim quartz watch with a clean dial and leather strap.',
 'A slim, understated timepiece with a 38mm case, clean dial and genuine leather strap.',
 '["38mm case","Quartz movement","Genuine leather strap","30m water resistant"]',
 '[{"src":"https://picsum.photos/seed/minimal-watch/900/1100","alt":"Minimalist watch"}]',
 '[]','["watch","accessories"]','active','NV-MINIMAL-WATCH-006',18,1),

('p-007','ceramic-table-lamp','Ceramic Table Lamp (Demo)','NOVARA','cat-home-living',134,NULL,'USD',4.7,91,1,1,0,0,
 'Hand-thrown ceramic lamp with linen shade.',
 'A hand-thrown ceramic base with a soft matte glaze, paired with a natural linen shade.',
 '["Hand-thrown ceramic base","Linen shade","E26 socket","Warm diffuse light"]',
 '[{"src":"https://picsum.photos/seed/ceramic-lamp/900/1100","alt":"Ceramic table lamp"}]',
 '[]','["lamp","home","lighting"]','active','NV-CERAMIC-LAMP-007',12,1),

('p-008','stoneware-mug-set','Stoneware Mug Set (Demo)','NOVARA','cat-home-living',48,NULL,'USD',4.5,256,1,0,0,0,
 'Set of four hand-glazed stoneware mugs.',
 'A set of four hand-glazed stoneware mugs in a muted, earthy palette.',
 '["Set of 4","Hand-glazed stoneware","Microwave safe","Dishwasher safe"]',
 '[{"src":"https://picsum.photos/seed/stoneware-mugs/900/1100","alt":"Stoneware mug set"}]',
 '[]','["mugs","home","kitchen"]','active','NV-STONEWARE-MUGS-008',44,1),

('p-009','linen-bedding-set','Linen Bedding Set (Demo)','NOVARA','cat-home-living',248,298,'USD',4.9,178,1,0,1,0,
 'Stonewashed linen duvet and pillowcase set.',
 'A stonewashed linen duvet cover and two pillowcases. Breathable, softening with every wash.',
 '["Stonewashed linen","Duvet + 2 pillowcases","Breathable","Gets softer over time"]',
 '[{"src":"https://picsum.photos/seed/linen-bedding/900/1100","alt":"Linen bedding set"}]',
 '[{"id":"v-full","name":"Size","value":"Full","inStock":true,"stockQuantity":8},{"id":"v-queen","name":"Size","value":"Queen","inStock":true,"stockQuantity":12},{"id":"v-king","name":"Size","value":"King","inStock":true,"stockQuantity":6}]',
 '["bedding","linen","home"]','active','NV-LINEN-BEDDING-009',26,1),

('p-010','suede-loafers','Suede Loafers (Demo)','NOVARA','cat-footwear',168,NULL,'USD',4.5,112,1,0,0,0,
 'Hand-stitched suede loafers with a rubber sole.',
 'A classic penny loafer in soft suede with a cushioned insole and a durable rubber sole.',
 '["Soft suede upper","Cushioned insole","Rubber sole","Hand-stitched"]',
 '[{"src":"https://picsum.photos/seed/suede-loafers/900/1100","alt":"Suede loafers"}]',
 '[{"id":"v-7","name":"Size","value":"7","inStock":true,"stockQuantity":5},{"id":"v-8","name":"Size","value":"8","inStock":true,"stockQuantity":7},{"id":"v-9","name":"Size","value":"9","inStock":true,"stockQuantity":6},{"id":"v-10","name":"Size","value":"10","inStock":true,"stockQuantity":4},{"id":"v-11","name":"Size","value":"11","inStock":false,"stockQuantity":0}]',
 '["shoes","loafers","footwear"]','active','NV-SUEDE-LOAFERS-010',22,1);
