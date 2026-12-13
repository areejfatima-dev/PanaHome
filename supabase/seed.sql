-- Demo seed: 6 Lahore properties (4 available, 2 pending) for testseller2@example.com, with a floor + 2 captured rooms per available property. Idempotent by title + seller_id.

DO $$
DECLARE
  v_seller_id uuid;
  prop record;
  new_floor_id uuid;
  seed_props jsonb := '[
    {
      "title": "3-Bed House in Bahria Town",
      "description": "Spacious double-storey house in Bahria Town with a lawn, car porch and modern kitchen.",
      "property_type": "house",
      "area": 2700,
      "price": 28500000,
      "location": "Bahria Town",
      "city": "Lahore",
      "state": "Punjab",
      "total_floors": 2,
      "status": "available"
    },
    {
      "title": "2-Bed Apartment in DHA Phase 6",
      "description": "Bright second-floor apartment near Main Boulevard with covered parking and lift access.",
      "property_type": "apartment",
      "area": 1250,
      "price": 22000000,
      "location": "DHA Phase 6",
      "city": "Lahore",
      "state": "Punjab",
      "total_floors": 5,
      "status": "available"
    },
    {
      "title": "1 Kanal Residential Plot in DHA Phase 8",
      "description": "Corner residential plot on a 40-ft road, ready for construction in a developed block.",
      "property_type": "land",
      "area": 4500,
      "price": 95000000,
      "location": "DHA Phase 8",
      "city": "Lahore",
      "state": "Punjab",
      "total_floors": 0,
      "status": "available"
    },
    {
      "title": "Commercial Shop in Gulberg III",
      "description": "Ground-floor commercial shop on a busy main road, suitable for retail or a cafe.",
      "property_type": "commercial",
      "area": 900,
      "price": 65000000,
      "location": "Gulberg III",
      "city": "Lahore",
      "state": "Punjab",
      "total_floors": 1,
      "status": "available"
    },
    {
      "title": "5 Marla House in Johar Town",
      "description": "Well-maintained 5 marla house near Emporium Mall with three bedrooms and a servant quarter.",
      "property_type": "house",
      "area": 1350,
      "price": 21500000,
      "location": "Johar Town",
      "city": "Lahore",
      "state": "Punjab",
      "total_floors": 2,
      "status": "pending"
    },
    {
      "title": "Luxury Flat in Gulberg II",
      "description": "Furnished luxury flat with a balcony view, gym access and 24/7 security.",
      "property_type": "apartment",
      "area": 1800,
      "price": 45000000,
      "location": "Gulberg II",
      "city": "Lahore",
      "state": "Punjab",
      "total_floors": 8,
      "status": "pending"
    }
  ]'::jsonb;
BEGIN
  SELECT u.id INTO v_seller_id
  FROM auth.users u
  WHERE u.email = 'testseller2@example.com'
  LIMIT 1;

  IF v_seller_id IS NULL THEN
    RAISE EXCEPTION 'Seed seller testseller2@example.com not found in auth.users';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_seller_id) THEN
    RAISE EXCEPTION 'Profile row missing for testseller2@example.com';
  END IF;

  -- Properties (skip any that already exist for this seller with the same title)
  FOR prop IN
    SELECT *
    FROM jsonb_to_recordset(seed_props) AS x(
      title text,
      description text,
      property_type text,
      area numeric,
      price numeric,
      location text,
      city text,
      state text,
      total_floors integer,
      status text
    )
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.title = prop.title AND p.seller_id = v_seller_id
    ) THEN
      INSERT INTO public.properties (
        seller_id, title, description, property_type, area, price,
        location, city, state, total_floors, status
      ) VALUES (
        v_seller_id, prop.title, prop.description, prop.property_type, prop.area, prop.price,
        prop.location, prop.city, prop.state, prop.total_floors, prop.status
      );
    END IF;
  END LOOP;

  -- One floor + two captured rooms for each seeded available property
  FOR prop IN
    SELECT p.id, p.title
    FROM public.properties p
    WHERE p.seller_id = v_seller_id
      AND p.status = 'available'
      AND p.title = ANY (ARRAY[
        '3-Bed House in Bahria Town',
        '2-Bed Apartment in DHA Phase 6',
        '1 Kanal Residential Plot in DHA Phase 8',
        'Commercial Shop in Gulberg III'
      ])
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.property_floors pf
      WHERE pf.property_id = prop.id AND pf.floor_number = 1
    ) THEN
      INSERT INTO public.property_floors (property_id, floor_number, name)
      VALUES (prop.id, 1, 'Ground Floor')
      RETURNING id INTO new_floor_id;

      INSERT INTO public.property_rooms (floor_id, name, type, capture_status, quality_tier, spot_count)
      VALUES
        (new_floor_id, 'Living Room', 'living_room', 'completed', 'full', 8),
        (new_floor_id, 'Master Bedroom', 'bedroom', 'completed', 'full', 6);
    END IF;
  END LOOP;
END $$;
