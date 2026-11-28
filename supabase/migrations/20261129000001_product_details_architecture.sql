-- =============================================================================
-- LevUp Projects — Product Details Architecture, Packages & Private Deliverables
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Delivery methods reference table (separate from package edition)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.delivery_methods (
    code TEXT PRIMARY KEY CHECK (code IN ('digital', 'physical_kit', 'hybrid')),
    label TEXT NOT NULL,
    short_label TEXT NOT NULL,
    description TEXT NOT NULL,
    requires_shipping_address BOOLEAN NOT NULL DEFAULT false,
    sort_order SMALLINT NOT NULL DEFAULT 0
);

ALTER TABLE public.delivery_methods ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Delivery methods are publicly readable" ON public.delivery_methods;
CREATE POLICY "Delivery methods are publicly readable"
    ON public.delivery_methods FOR SELECT
    TO anon, authenticated
    USING (true);

REVOKE ALL ON public.delivery_methods FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.delivery_methods TO anon, authenticated;

INSERT INTO public.delivery_methods (code, label, short_label, description, requires_shipping_address, sort_order)
VALUES
    (
        'digital',
        'Digital deliverables (recommended)',
        'Digital deliverables',
        'Instant signed access to licensed edition files, documentation, and setup guidance after order confirmation.',
        false,
        1
    ),
    (
        'physical_kit',
        'Tested hardware kit (courier dispatch)',
        'Hardware kit',
        'Pre-verified hardware components packed and dispatched with tracked courier delivery.',
        true,
        2
    ),
    (
        'hybrid',
        'Digital deliverables + Hardware kit',
        'Digital + Hardware kit',
        'Immediate digital downloads plus tested hardware components dispatched together.',
        true,
        3
    )
ON CONFLICT (code) DO UPDATE
SET
    label = EXCLUDED.label,
    short_label = EXCLUDED.short_label,
    description = EXCLUDED.description,
    requires_shipping_address = EXCLUDED.requires_shipping_address,
    sort_order = EXCLUDED.sort_order;

-- -----------------------------------------------------------------------------
-- 2. Extend public.projects with DB-backed product detail structures
-- -----------------------------------------------------------------------------
ALTER TABLE public.projects
    ADD COLUMN IF NOT EXISTS overview_paragraphs TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS what_it_does JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS technical_specs JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS comparison_features JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS delivery_summary JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS security_notice TEXT NOT NULL DEFAULT 'Detailed source code and build files available only with an eligible purchase.',
    ADD COLUMN IF NOT EXISTS requirements TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS compatibility TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS exclusions TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS customization_summary TEXT NOT NULL DEFAULT 'Need changes to this project (features, hardware, or integration)? We can customize it for your application.',
    ADD COLUMN IF NOT EXISTS primary_image_url TEXT,
    ADD COLUMN IF NOT EXISTS recommended_rank INT NOT NULL DEFAULT 100;

GRANT SELECT (
    id,
    slug,
    title,
    summary,
    category_id,
    project_type,
    delivery_type,
    difficulty,
    technologies,
    deliverables,
    customizable,
    starting_price_paise,
    is_published,
    created_at,
    updated_at,
    overview_paragraphs,
    what_it_does,
    technical_specs,
    comparison_features,
    delivery_summary,
    security_notice,
    requirements,
    compatibility,
    exclusions,
    customization_summary,
    primary_image_url,
    recommended_rank
) ON public.projects TO anon, authenticated;

GRANT SELECT ON public.categories TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 3. Refactor public.project_packages to Pro / Elite / Ultimate + availability
-- -----------------------------------------------------------------------------
DO $$
DECLARE
    v_constraint TEXT;
BEGIN
    FOR v_constraint IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public.project_packages'::regclass
          AND contype = 'c'
          AND pg_get_constraintdef(oid) LIKE '%Basic%'
    LOOP
        EXECUTE format('ALTER TABLE public.project_packages DROP CONSTRAINT %I', v_constraint);
    END LOOP;
END $$;

UPDATE public.project_packages
SET name = CASE name
    WHEN 'Basic' THEN 'Pro'
    WHEN 'Standard' THEN 'Elite'
    WHEN 'Premium' THEN 'Ultimate'
    ELSE name
END
WHERE name IN ('Basic', 'Standard', 'Premium');

ALTER TABLE public.project_packages
    DROP CONSTRAINT IF EXISTS project_packages_name_check;
ALTER TABLE public.project_packages
    ADD CONSTRAINT project_packages_name_check CHECK (name IN ('Pro', 'Elite', 'Ultimate'));

ALTER TABLE public.project_packages
    ADD COLUMN IF NOT EXISTS edition_rank SMALLINT NOT NULL DEFAULT 1 CHECK (edition_rank BETWEEN 1 AND 3),
    ADD COLUMN IF NOT EXISTS is_available BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS stock_status TEXT NOT NULL DEFAULT 'in_stock' CHECK (stock_status IN ('in_stock', 'limited', 'out_of_stock')),
    ADD COLUMN IF NOT EXISTS delivery_estimate TEXT NOT NULL DEFAULT 'Instant digital access',
    ADD COLUMN IF NOT EXISTS support_summary TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS allowed_delivery_methods TEXT[] NOT NULL DEFAULT ARRAY['digital']::TEXT[],
    ADD COLUMN IF NOT EXISTS delivery_fees_paise JSONB NOT NULL DEFAULT '{"digital": 0}'::jsonb,
    ADD COLUMN IF NOT EXISTS feature_matrix JSONB NOT NULL DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS footnote TEXT;

ALTER TABLE public.project_packages
    DROP CONSTRAINT IF EXISTS project_packages_delivery_methods_check;
ALTER TABLE public.project_packages
    ADD CONSTRAINT project_packages_delivery_methods_check
    CHECK (
        cardinality(allowed_delivery_methods) > 0
        AND allowed_delivery_methods <@ ARRAY['digital', 'physical_kit', 'hybrid']::TEXT[]
    );

UPDATE public.project_packages
SET edition_rank = CASE name
    WHEN 'Pro' THEN 1
    WHEN 'Elite' THEN 2
    WHEN 'Ultimate' THEN 3
    ELSE 1
END;

CREATE INDEX IF NOT EXISTS idx_project_packages_project_rank
    ON public.project_packages (project_id, edition_rank, price_paise);

GRANT SELECT (
    id,
    project_id,
    name,
    price_paise,
    short_description,
    deliverables,
    free_revisions,
    revision_window_days,
    support_days,
    edition_rank,
    is_available,
    stock_status,
    delivery_estimate,
    support_summary,
    allowed_delivery_methods,
    delivery_fees_paise,
    feature_matrix,
    footnote
) ON public.project_packages TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. Product gallery media & project FAQs tables
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_media (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    image_url TEXT,
    image_id TEXT,
    alt_text TEXT NOT NULL,
    caption TEXT NOT NULL DEFAULT '',
    focus_position TEXT NOT NULL DEFAULT '50% 50%',
    sort_order SMALLINT NOT NULL DEFAULT 0,
    is_primary BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_media_project_sort
    ON public.project_media (project_id, sort_order);

ALTER TABLE public.project_media ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Published project media is publicly readable" ON public.project_media;
CREATE POLICY "Published project media is publicly readable"
    ON public.project_media FOR SELECT
    TO anon, authenticated
    USING (
        (SELECT public.is_admin())
        OR EXISTS (
            SELECT 1
            FROM public.projects p
            WHERE p.id = project_media.project_id
              AND p.is_published = true
        )
    );

DROP POLICY IF EXISTS "Admins manage project media" ON public.project_media;
CREATE POLICY "Admins manage project media"
    ON public.project_media FOR ALL
    TO authenticated
    USING ((SELECT public.is_admin()))
    WITH CHECK ((SELECT public.is_admin()));

REVOKE ALL ON public.project_media FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.project_media TO anon, authenticated;

CREATE TABLE IF NOT EXISTS public.project_faqs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    sort_order SMALLINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_faqs_project_sort
    ON public.project_faqs (project_id, sort_order);

ALTER TABLE public.project_faqs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Published project FAQs are publicly readable" ON public.project_faqs;
CREATE POLICY "Published project FAQs are publicly readable"
    ON public.project_faqs FOR SELECT
    TO anon, authenticated
    USING (
        (SELECT public.is_admin())
        OR EXISTS (
            SELECT 1
            FROM public.projects p
            WHERE p.id = project_faqs.project_id
              AND p.is_published = true
        )
    );

DROP POLICY IF EXISTS "Admins manage project FAQs" ON public.project_faqs;
CREATE POLICY "Admins manage project FAQs"
    ON public.project_faqs FOR ALL
    TO authenticated
    USING ((SELECT public.is_admin()))
    WITH CHECK ((SELECT public.is_admin()));

REVOKE ALL ON public.project_faqs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.project_faqs TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 5. Protected deliverables & private storage bucket
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.package_edition_rank(edition_name TEXT)
RETURNS SMALLINT
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
    SELECT CASE edition_name
        WHEN 'Pro' THEN 1::smallint
        WHEN 'Basic' THEN 1::smallint
        WHEN 'Elite' THEN 2::smallint
        WHEN 'Standard' THEN 2::smallint
        WHEN 'Ultimate' THEN 3::smallint
        WHEN 'Premium' THEN 3::smallint
        ELSE 0::smallint
    END;
$$;

CREATE TABLE IF NOT EXISTS public.project_deliverable_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    edition_name TEXT NOT NULL CHECK (edition_name IN ('Pro', 'Elite', 'Ultimate')),
    file_label TEXT NOT NULL,
    file_kind TEXT NOT NULL CHECK (file_kind IN ('source_code', 'cad_files', 'schematic', 'documentation', 'bom', 'bundle')),
    file_size_bytes INT NOT NULL CHECK (file_size_bytes > 0),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT project_deliverable_files_unique_label UNIQUE (project_id, edition_name, file_label)
);

CREATE INDEX IF NOT EXISTS idx_project_deliverable_files_project_edition
    ON public.project_deliverable_files (project_id, edition_name)
    WHERE is_active = true;

ALTER TABLE public.project_deliverable_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Entitled purchasers read deliverable metadata" ON public.project_deliverable_files;
CREATE POLICY "Entitled purchasers read deliverable metadata"
    ON public.project_deliverable_files FOR SELECT
    TO authenticated
    USING (
        (SELECT public.is_admin())
        OR (
            is_active = true
            AND (
                EXISTS (
                    SELECT 1
                    FROM public.order_items oi
                    JOIN public.orders o ON o.id = oi.order_id
                    WHERE o.user_id = (SELECT auth.uid())
                      AND oi.project_id = project_deliverable_files.project_id
                      AND o.status IN ('paid', 'in_progress', 'qa_review', 'shipped', 'delivered')
                      AND public.package_edition_rank(oi.package_name) >= public.package_edition_rank(project_deliverable_files.edition_name)
                )
                OR EXISTS (
                    SELECT 1
                    FROM public.deliverable_entitlements de
                    JOIN public.orders o ON o.id = de.order_id
                    JOIN public.order_items oi ON oi.order_id = o.id
                    WHERE de.user_id = (SELECT auth.uid())
                      AND de.is_active = true
                      AND oi.project_id = project_deliverable_files.project_id
                      AND o.status IN ('paid', 'in_progress', 'qa_review', 'shipped', 'delivered')
                      AND public.package_edition_rank(oi.package_name) >= public.package_edition_rank(project_deliverable_files.edition_name)
                )
            )
        )
    );

DROP POLICY IF EXISTS "Admins manage deliverable file metadata" ON public.project_deliverable_files;
CREATE POLICY "Admins manage deliverable file metadata"
    ON public.project_deliverable_files FOR ALL
    TO authenticated
    USING ((SELECT public.is_admin()))
    WITH CHECK ((SELECT public.is_admin()));

REVOKE ALL ON public.project_deliverable_files FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, project_id, edition_name, file_label, file_kind, file_size_bytes, is_active, created_at)
    ON public.project_deliverable_files TO authenticated;

-- Secret storage object paths live exclusively in private schema (not exposed to PostgREST)
CREATE TABLE IF NOT EXISTS private.project_deliverable_objects (
    deliverable_id UUID PRIMARY KEY REFERENCES public.project_deliverable_files(id) ON DELETE CASCADE,
    object_path TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

REVOKE ALL ON TABLE private.project_deliverable_objects FROM PUBLIC, anon, authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'project-deliverables',
    'project-deliverables',
    false,
    52428800,
    ARRAY['application/zip', 'application/pdf', 'application/octet-stream', 'text/plain']
)
ON CONFLICT (id) DO UPDATE
SET
    public = false,
    file_size_limit = 52428800,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE OR REPLACE FUNCTION public.authorize_project_deliverable(target UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_claims JSONB;
    v_object_path TEXT;
BEGIN
    BEGIN
        v_claims := nullif(current_setting('request.jwt.claims', true), '')::jsonb;
    EXCEPTION WHEN others THEN
        v_claims := '{}'::jsonb;
    END;

    IF v_uid IS NULL OR COALESCE((v_claims ->> 'is_anonymous')::boolean, false) THEN
        RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
    END IF;

    PERFORM private.resource_rate('project-deliverable-download', 20, 60);

    SELECT o_map.object_path
    INTO v_object_path
    FROM public.project_deliverable_files df
    JOIN private.project_deliverable_objects o_map ON o_map.deliverable_id = df.id
    WHERE df.id = target
      AND df.is_active = true
      AND (
          public.is_admin()
          OR EXISTS (
              SELECT 1
              FROM public.order_items oi
              JOIN public.orders o ON o.id = oi.order_id
              WHERE o.user_id = v_uid
                AND oi.project_id = df.project_id
                AND o.status IN ('paid', 'in_progress', 'qa_review', 'shipped', 'delivered')
                AND public.package_edition_rank(oi.package_name) >= public.package_edition_rank(df.edition_name)
          )
          OR EXISTS (
              SELECT 1
              FROM public.deliverable_entitlements de
              JOIN public.orders o ON o.id = de.order_id
              JOIN public.order_items oi ON oi.order_id = o.id
              WHERE de.user_id = v_uid
                AND de.is_active = true
                AND oi.project_id = df.project_id
                AND o.status IN ('paid', 'in_progress', 'qa_review', 'shipped', 'delivered')
                AND public.package_edition_rank(oi.package_name) >= public.package_edition_rank(df.edition_name)
          )
      );

    IF v_object_path IS NULL THEN
        RAISE EXCEPTION 'File unavailable.' USING ERRCODE = '42501';
    END IF;

    RETURN v_object_path;
END;
$$;

REVOKE ALL ON FUNCTION public.authorize_project_deliverable(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.authorize_project_deliverable(UUID) TO authenticated;

-- -----------------------------------------------------------------------------
-- 6. Order item package & delivery snapshot columns + authoritative validation
-- -----------------------------------------------------------------------------
ALTER TABLE public.order_items
    ADD COLUMN IF NOT EXISTS package_id UUID REFERENCES public.project_packages(id),
    ADD COLUMN IF NOT EXISTS delivery_method TEXT NOT NULL DEFAULT 'digital' CHECK (delivery_method IN ('digital', 'physical_kit', 'hybrid')),
    ADD COLUMN IF NOT EXISTS delivery_fee_paise INT NOT NULL DEFAULT 0 CHECK (delivery_fee_paise >= 0),
    ADD COLUMN IF NOT EXISTS package_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb;

GRANT SELECT (package_id, delivery_method, delivery_fee_paise, package_snapshot)
    ON public.order_items TO authenticated;

CREATE OR REPLACE FUNCTION public.validate_project_selection(p_items JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_item JSONB;
    v_project_slug TEXT;
    v_package_id UUID;
    v_delivery_method TEXT;
    v_project RECORD;
    v_package RECORD;
    v_delivery RECORD;
    v_delivery_fee INT;
    v_line_total INT;
    v_subtotal INT := 0;
    v_seen TEXT[] := ARRAY[]::TEXT[];
    v_lines JSONB := '[]'::jsonb;
BEGIN
    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) < 1 OR jsonb_array_length(p_items) > 25 THEN
        RAISE EXCEPTION 'Choose between 1 and 25 valid projects before checkout.' USING ERRCODE = '22023';
    END IF;

    FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
    LOOP
        v_project_slug := btrim(coalesce(v_item ->> 'projectSlug', v_item ->> 'slug', ''));
        v_delivery_method := coalesce(nullif(btrim(v_item ->> 'deliveryMethod'), ''), 'digital');

        IF v_project_slug = '' OR v_delivery_method NOT IN ('digital', 'physical_kit', 'hybrid') THEN
            RAISE EXCEPTION 'Invalid project or delivery method.' USING ERRCODE = '22023';
        END IF;

        IF v_project_slug = ANY(v_seen) THEN
            RAISE EXCEPTION 'Duplicate project in checkout request.' USING ERRCODE = '22023';
        END IF;
        v_seen := array_append(v_seen, v_project_slug);

        BEGIN
            v_package_id := nullif(btrim(v_item ->> 'packageId'), '')::uuid;
        EXCEPTION WHEN invalid_text_representation THEN
            RAISE EXCEPTION 'Select a valid package edition before checkout.' USING ERRCODE = '22023';
        END;

        IF v_package_id IS NULL THEN
            RAISE EXCEPTION 'Select a package edition before checkout.' USING ERRCODE = '22023';
        END IF;

        SELECT id, slug, title, is_published
        INTO v_project
        FROM public.projects
        WHERE slug = v_project_slug;

        IF NOT FOUND OR v_project.is_published IS DISTINCT FROM true THEN
            RAISE EXCEPTION 'Selected project is unavailable.' USING ERRCODE = '42501';
        END IF;

        SELECT
            id,
            project_id,
            name,
            price_paise,
            short_description,
            deliverables,
            free_revisions,
            revision_window_days,
            support_days,
            is_available,
            stock_status,
            delivery_estimate,
            support_summary,
            allowed_delivery_methods,
            delivery_fees_paise
        INTO v_package
        FROM public.project_packages
        WHERE id = v_package_id
          AND project_id = v_project.id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Selected package edition does not belong to this project.' USING ERRCODE = '42501';
        END IF;

        IF v_package.is_available IS DISTINCT FROM true OR v_package.stock_status = 'out_of_stock' THEN
            RAISE EXCEPTION 'Selected package edition is currently unavailable.' USING ERRCODE = '42501';
        END IF;

        IF NOT (v_delivery_method = ANY(v_package.allowed_delivery_methods)) THEN
            RAISE EXCEPTION 'Selected delivery method is unavailable for this package edition.' USING ERRCODE = '22023';
        END IF;

        SELECT code, label, requires_shipping_address
        INTO v_delivery
        FROM public.delivery_methods
        WHERE code = v_delivery_method;

        v_delivery_fee := GREATEST(0, COALESCE((v_package.delivery_fees_paise ->> v_delivery_method)::INT, 0));
        v_line_total := v_package.price_paise + v_delivery_fee;
        v_subtotal := v_subtotal + v_line_total;

        v_lines := v_lines || jsonb_build_array(
            jsonb_build_object(
                'projectId', v_project.id,
                'projectSlug', v_project.slug,
                'projectTitle', v_project.title,
                'packageId', v_package.id,
                'packageName', v_package.name,
                'deliveryMethod', v_delivery.code,
                'deliveryMethodLabel', v_delivery.label,
                'requiresShippingAddress', v_delivery.requires_shipping_address,
                'unitPricePaise', v_package.price_paise,
                'deliveryFeePaise', v_delivery_fee,
                'lineTotalPaise', v_line_total,
                'deliveryEstimate', v_package.delivery_estimate,
                'packageSnapshot', jsonb_build_object(
                    'editionName', v_package.name,
                    'shortDescription', v_package.short_description,
                    'deliverables', to_jsonb(v_package.deliverables),
                    'freeRevisions', v_package.free_revisions,
                    'revisionWindowDays', v_package.revision_window_days,
                    'supportDays', v_package.support_days,
                    'supportSummary', v_package.support_summary,
                    'deliveryEstimate', v_package.delivery_estimate,
                    'deliveryMethod', v_delivery.code,
                    'deliveryMethodLabel', v_delivery.label,
                    'deliveryFeePaise', v_delivery_fee,
                    'unitPricePaise', v_package.price_paise
                )
            )
        );
    END LOOP;

    RETURN jsonb_build_object(
        'items', v_lines,
        'subtotalPaise', v_subtotal
    );
END;
$$;

REVOKE ALL ON FUNCTION public.validate_project_selection(JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_project_selection(JSONB) TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 7. Seed database-backed engineering projects, packages, media, specs, FAQs
-- -----------------------------------------------------------------------------
INSERT INTO public.projects (
    id,
    slug,
    title,
    summary,
    category_id,
    project_type,
    delivery_type,
    difficulty,
    technologies,
    deliverables,
    customizable,
    starting_price_paise,
    is_published,
    primary_image_url,
    recommended_rank,
    overview_paragraphs,
    what_it_does,
    technical_specs,
    comparison_features,
    delivery_summary,
    security_notice,
    requirements,
    compatibility,
    exclusions,
    customization_summary
)
VALUES
    (
        'PRJ-IRR-01',
        'esp32-smart-irrigation-controller',
        'ESP32 Smart Irrigation Controller',
        'A Wi-Fi enabled irrigation controller built with ESP32 that monitors soil moisture and automates watering based on real-time readings. Ideal for small farms, home gardens and academic/industry prototyping.',
        'cat-iot',
        'built-on-order',
        'hybrid',
        'intermediate',
        ARRAY['ESP32', 'Soil moisture monitoring', 'Wi-Fi', 'C++'],
        ARRAY['Source files', 'Setup documentation', 'Implementation guidance'],
        true,
        249900,
        true,
        '/projects/embedded-weather-station.jpg',
        1,
        ARRAY[
            'The ESP32 Smart Irrigation Controller is an IoT-based project that monitors soil moisture and controls irrigation automatically. It uses an ESP32 controller with a soil moisture sensor to make watering decisions and can be accessed over Wi-Fi for real-time status and control.',
            'This project is a practical, modifiable solution for smart farming, garden automation and academic IoT applications, with well-structured files and documentation to help you set it up and adapt it to your needs.'
        ],
        '[
            {"title":"Monitors soil moisture","description":"Reads calibrated moisture probe levels at configurable intervals.","icon":"droplets"},
            {"title":"Automates irrigation","description":"Controls a water pump or solenoid valve based on target moisture thresholds.","icon":"cog"},
            {"title":"Wi-Fi connectivity","description":"Access live telemetry, pump state, and manual override over a local network.","icon":"wifi"},
            {"title":"Suitable for real use cases","description":"Engineered for home gardens, small farms, and deployable academic prototypes.","icon":"sprout"}
        ]'::jsonb,
        '[
            {"label":"Controller","value":"ESP32 (Wi-Fi enabled dual-core microcontroller)"},
            {"label":"Connectivity","value":"Wi-Fi (2.4 GHz 802.11 b/g/n) with local web dashboard"},
            {"label":"Software environment","value":"Arduino IDE / PlatformIO compatible firmware"},
            {"label":"Required components","value":"ESP32 DevKit, capacitive soil moisture sensor, 5V relay module, 5V/12V water pump or solenoid valve"},
            {"label":"Application","value":"Smart agriculture, greenhouse garden automation, telemetry evaluation"},
            {"label":"Requirements","value":"Basic familiarity with Arduino IDE and low-voltage breadboard/relay wiring"}
        ]'::jsonb,
        '[
            {"label":"Project source files (complete)","featureKey":"sourceFiles"},
            {"label":"Setup documentation","featureKey":"setupDocs"},
            {"label":"Implementation guidance","featureKey":"implementationGuidance"},
            {"label":"Component selection guide","featureKey":"componentGuide"},
            {"label":"Application customization notes","featureKey":"customizationNotes"},
            {"label":"Optional hardware (if selected)","featureKey":"optionalHardware"}
        ]'::jsonb,
        '[
            {"title":"Digital files","description":"Project source files, configuration templates, and supporting assets based on your selected edition.","icon":"folder"},
            {"title":"Documentation","description":"Step-by-step wiring guide, pin mapping tables, calibration checklist, and usage instructions.","icon":"book"},
            {"title":"Project assistance","description":"Dedicated technical walkthroughs and practical support for initial bring-up and threshold tuning.","icon":"headphones"}
        ]'::jsonb,
        'Detailed source code and build files available only with an eligible purchase.',
        ARRAY[
            'Basic understanding of microcontrollers (ESP32 / Arduino ecosystem).',
            'Arduino IDE or VS Code with PlatformIO installed on your computer.',
            '5V/12V bench supply or USB power adapter for pump actuation stages.'
        ],
        ARRAY[
            'Works with standard ESP32 DevKit V1 and ESP32-WROOM development boards.',
            'Compatible with capacitive soil moisture sensors and optocoupler relay boards.',
            'Tooling tested on Windows 11, macOS, and Ubuntu Linux.'
        ],
        ARRAY[
            'Not a consumer plug-and-play appliance; user assembly required unless hardware kit selected.',
            'Field plumbing, PVC piping, and outdoor weatherproof trench installation are not included.',
            'Hosted cloud subscription and mobile app store publishing require custom development scope.'
        ],
        'Need changes to this project (extra zones, GSM/LoRa telemetry, solar MPPT, or MQTT broker integration)? We can customize it for your application.'
    ),
    (
        'PRJ-WTH-02',
        'esp32-weather-monitoring-station',
        'ESP32 Weather Monitoring Station',
        'Monitor ambient temperature, barometric pressure, humidity, and solar irradiance with an ESP32 telemetry node and local charting dashboard.',
        'cat-iot',
        'ready-made',
        'hybrid',
        'beginner',
        ARRAY['ESP32', 'BME280', 'MQTT', 'Time-Series Logging'],
        ARRAY['Firmware bundle', 'Wiring schematic', 'Setup guide'],
        true,
        219900,
        true,
        '/projects/embedded-weather-station.jpg',
        2,
        ARRAY[
            'The ESP32 Weather Monitoring Station captures synchronized micro-climate telemetry using precision I2C environmental sensors and publishes structured readings over Wi-Fi.',
            'Built for campus weather studies, balcony gardening, and reliable low-power deep-sleep sensor logging.'
        ],
        '[
            {"title":"Multi-sensor telemetry","description":"Samples temperature, relative humidity, and barometric pressure continuously.","icon":"droplets"},
            {"title":"Deep-sleep budgeting","description":"Configurable wake cycles preserve battery capacity across multi-day deployments.","icon":"cog"},
            {"title":"Wi-Fi & MQTT stream","description":"Publishes JSON sensor packets cleanly to local brokers or browser dashboards.","icon":"wifi"},
            {"title":"Field-ready enclosure notes","description":"Includes vented Stevenson screen mounting guidance and rain-shield tips.","icon":"sprout"}
        ]'::jsonb,
        '[
            {"label":"Controller","value":"ESP32-WROOM-32 DevKit"},
            {"label":"Connectivity","value":"Wi-Fi 2.4 GHz + MQTT / HTTP JSON"},
            {"label":"Software environment","value":"Arduino IDE 2.x / ESP-IDF"},
            {"label":"Sensors","value":"BME280 temperature/humidity/pressure module"},
            {"label":"Power","value":"5V USB or LiFePO4 battery pack via solar charger"}
        ]'::jsonb,
        '[
            {"label":"Project source files (complete)","featureKey":"sourceFiles"},
            {"label":"Setup documentation","featureKey":"setupDocs"},
            {"label":"Implementation guidance","featureKey":"implementationGuidance"},
            {"label":"Optional hardware (if selected)","featureKey":"optionalHardware"}
        ]'::jsonb,
        '[
            {"title":"Digital files","description":"Telemetry firmware, broker Docker Compose file, and schematic PDF.","icon":"folder"},
            {"title":"Documentation","description":"Sensor I2C pull-up checklist and deep-sleep current measurement guide.","icon":"book"},
            {"title":"Project assistance","description":"Setup support during initial flash and dashboard verification.","icon":"headphones"}
        ]'::jsonb,
        'Detailed source code and build files available only with an eligible purchase.',
        ARRAY[
            'Arduino IDE installed with ESP32 board package.',
            'Local 2.4 GHz Wi-Fi network for telemetry streaming.'
        ],
        ARRAY[
            'Works with BME280 and DHT22 breakout modules.',
            'Supports Windows, macOS, and Linux serial flashing.'
        ],
        ARRAY[
            'Outdoor pole mounting hardware is excluded from digital editions.',
            'Long-range LoRa gateway repeaters require a separate custom add-on.'
        ],
        'Need solar telemetry sizing, RS-485 anemometer support, or custom cloud alerts? Request an engineering modification.'
    ),
    (
        'PRJ-GRN-03',
        'smart-greenhouse-monitoring-system',
        'Smart Greenhouse Monitoring System',
        'Closed-loop microclimate controller coordinating ventilation fans, grow light schedules, and humidity misting for greenhouse bays.',
        'cat-iot',
        'customizable',
        'digital',
        'intermediate',
        ARRAY['ESP32', 'I2C Sensors', 'PWM Fan Control', 'WebSockets'],
        ARRAY['Firmware source', 'Wiring guide', 'Calibration sheet'],
        true,
        279900,
        true,
        '/projects/iot-smart-energy-monitor.jpg',
        3,
        ARRAY[
            'Designed for controlled-environment agriculture, this system automates greenhouse vent fans, misting relays, and grow light schedules using hysteresis control curves.',
            'Offered in focused Pro and Elite digital editions for rapid academic or prototype lab bring-up.'
        ],
        '[
            {"title":"Hysteresis climate control","description":"Prevents rapid relay chatter across fan and misting thresholds.","icon":"cog"},
            {"title":"VPD & dew-point tracking","description":"Computes Vapor Pressure Deficit continuously for plant stress insight.","icon":"droplets"},
            {"title":"Live WebSocket interface","description":"Inspect real-time curves and manual overrides from any local browser.","icon":"wifi"},
            {"title":"Scalable zone architecture","description":"Clean modular code ready for multi-bay greenhouse expansion.","icon":"sprout"}
        ]'::jsonb,
        '[
            {"label":"Controller","value":"ESP32 Dual-Core MCU"},
            {"label":"Actuation channels","value":"4 isolated relay / PWM outputs"},
            {"label":"Software environment","value":"PlatformIO + TypeScript dashboard"},
            {"label":"Control logic","value":"Configurable PID/hysteresis schedules"}
        ]'::jsonb,
        '[
            {"label":"Project source files (complete)","featureKey":"sourceFiles"},
            {"label":"Setup documentation","featureKey":"setupDocs"},
            {"label":"Implementation guidance","featureKey":"implementationGuidance"},
            {"label":"VPD tuning notes","featureKey":"customizationNotes"}
        ]'::jsonb,
        '[
            {"title":"Digital files","description":"Full firmware repository, dashboard build scripts, and wiring diagram.","icon":"folder"},
            {"title":"Documentation","description":"VPD formula reference, relay isolation notes, and commissioning checklist.","icon":"book"},
            {"title":"Project assistance","description":"Guided review of threshold tables and sensor calibration.","icon":"headphones"}
        ]'::jsonb,
        'Detailed source code and build files available only with an eligible purchase.',
        ARRAY[
            'Familiarity with AC/DC relay isolation safety.',
            'Node.js LTS if rebuilding the embedded web dashboard.'
        ],
        ARRAY[
            'Standard SHT31 / BME280 greenhouse sensor probes.',
            '4-channel 5V opto-isolated relay boards.'
        ],
        ARRAY[
            'High-voltage mains wiring must be performed by qualified technicians.',
            'Physical greenhouse frame actuators are not shipped in digital editions.'
        ],
        'Available for multi-sensor CO2 / EC / pH nutrient dosing extensions upon request.'
    ),
    (
        'PRJ-WTR-04',
        'iot-water-level-monitoring-system',
        'IoT Water Level Monitoring System',
        'Ultrasonic tank level telemetry with dry-run pump cutout, overflow alarms, and mobile-friendly status reporting over Wi-Fi.',
        'cat-iot',
        'ready-made',
        'hybrid',
        'beginner',
        ARRAY['ESP32', 'JSN-SR04T', 'Wi-Fi', 'Pump Protection'],
        ARRAY['Firmware bundle', 'Tank geometry calculator', 'Schematic'],
        false,
        199900,
        true,
        '/projects/iot-smart-energy-monitor.jpg',
        4,
        ARRAY[
            'Measures overhead and sump tank water levels non-contact using sealed waterproof ultrasonic transducers with rolling median noise filtering.',
            'Includes automated pump dry-run protection and overflow cutoff interlocks.'
        ],
        '[
            {"title":"Ultrasonic depth sensing","description":"Filters surface ripple noise for steady tank percentage readings.","icon":"droplets"},
            {"title":"Dry-run & overflow cutout","description":"Protects water pumps with dual high/low safety bounds.","icon":"cog"},
            {"title":"Over-Wi-Fi telemetry","description":"Checks live sump and overhead tank levels on your local network.","icon":"wifi"},
            {"title":"Residential & lab ready","description":"Compact DIN/wall enclosure notes suited for utility installations.","icon":"sprout"}
        ]'::jsonb,
        '[
            {"label":"Controller","value":"ESP32 / NodeMCU compatible"},
            {"label":"Sensor","value":"JSN-SR04T waterproof ultrasonic transducer"},
            {"label":"Range","value":"25 cm to 400 cm usable tank height"},
            {"label":"Safety","value":"Timeout dry-run protection routine"}
        ]'::jsonb,
        '[
            {"label":"Project source files (complete)","featureKey":"sourceFiles"},
            {"label":"Setup documentation","featureKey":"setupDocs"},
            {"label":"Implementation guidance","featureKey":"implementationGuidance"},
            {"label":"Optional hardware (if selected)","featureKey":"optionalHardware"}
        ]'::jsonb,
        '[
            {"title":"Digital files","description":"Verified firmware, echo-filtering module, and wiring schematic.","icon":"folder"},
            {"title":"Documentation","description":"Tank volume calibration spreadsheet and transducer placement diagram.","icon":"book"},
            {"title":"Project assistance","description":"Remote verification help during dry bench testing.","icon":"headphones"}
        ]'::jsonb,
        'Detailed source code and build files available only with an eligible purchase.',
        ARRAY[
            'USB data cable and Arduino IDE configured for ESP32.',
            'Tank height and dead-zone dimensions before flashing.'
        ],
        ARRAY[
            'Waterproof JSN-SR04T 5V ultrasonic modules.',
            'Compatible with single-phase starter relays (via isolator).'
        ],
        ARRAY[
            'Direct mains contactor installation is user responsibility.',
            'Pro Edition covers digital deliverables only.'
        ],
        'Need multi-tank Rs485 telemetry or LoRa bridge? Contact us for custom adaptation.'
    ),
    (
        'PRJ-RVR-05',
        'autonomous-line-follower-robot',
        'Autonomous Line Follower & Obstacle Rover',
        'PID-tuned differential-drive mobile rover combining 5-channel IR array tracking with ultrasonic collision avoidance.',
        'cat-robotics',
        'built-on-order',
        'hybrid',
        'advanced',
        ARRAY['STM32 / ESP32', 'PID Control', 'IR Array', 'Motor Driver'],
        ARRAY['C++ PID firmware', 'Chassis DXF drawings', 'Wiring schematic'],
        true,
        299900,
        true,
        '/projects/autonomous-line-follower-robot.jpg',
        5,
        ARRAY[
            'A competition-grade differential-drive robotic rover implementing real-time PID path following and deterministic obstacle avoidance maneuvers.',
            'Delivered with clean modular control loops, motor characterization notes, and 2D acrylic chassis CAD cut files.'
        ],
        '[
            {"title":"Closed-loop PID steering","description":"Smooth high-speed cornering across sharp 90-degree track junctions.","icon":"cog"},
            {"title":"Ultrasonic avoidance","description":"Halts or detours cleanly around track obstructions without stalling.","icon":"wifi"},
            {"title":"Modular motor abstraction","description":"Clean TB6612FNG / L298N driver interface swaps easily across builds.","icon":"sprout"},
            {"title":"Calibration telemetry","description":"Live serial gain tuning mode speeds up lab PID parameter calibration.","icon":"droplets"}
        ]'::jsonb,
        '[
            {"label":"Controller","value":"ESP32 / Arduino Mega option"},
            {"label":"Sensors","value":"5-channel analog IR array + HC-SR04"},
            {"label":"Motor driver","value":"TB6612FNG dual H-bridge (recommended)"},
            {"label":"Chassis","value":"3mm laser-cut acrylic CAD DXF included"}
        ]'::jsonb,
        '[
            {"label":"Project source files (complete)","featureKey":"sourceFiles"},
            {"label":"Setup documentation","featureKey":"setupDocs"},
            {"label":"Implementation guidance","featureKey":"implementationGuidance"},
            {"label":"Optional hardware (if selected)","featureKey":"optionalHardware"}
        ]'::jsonb,
        '[
            {"title":"Digital files","description":"PID firmware source, CAD chassis DXF, and electrical BOM.","icon":"folder"},
            {"title":"Documentation","description":"Ziegler-Nichols PID tuning workflow and power distribution guide.","icon":"book"},
            {"title":"Project assistance","description":"Gain tuning review with LevUp robotics engineers.","icon":"headphones"}
        ]'::jsonb,
        'Detailed source code and build files available only with an eligible purchase.',
        ARRAY[
            '2S Li-ion (7.4V) battery pack and balanced charger.',
            'Basic soldering tools for motor lead termination.'
        ],
        ARRAY[
            'Supports N20 micro metal gearmotors and BO motors.',
            'Firmware compiles in Arduino IDE and PlatformIO.'
        ],
        ARRAY[
            'Batteries cannot be air-shipped in standard courier kits.',
            'Arena floor mats are excluded.'
        ],
        'Need ROS2 micro-ROS bridge or LiDAR SLAM upgrade? Request custom robotics integration.'
    )
ON CONFLICT (id) DO UPDATE
SET
    slug = EXCLUDED.slug,
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category_id = EXCLUDED.category_id,
    project_type = EXCLUDED.project_type,
    delivery_type = EXCLUDED.delivery_type,
    difficulty = EXCLUDED.difficulty,
    technologies = EXCLUDED.technologies,
    deliverables = EXCLUDED.deliverables,
    customizable = EXCLUDED.customizable,
    starting_price_paise = EXCLUDED.starting_price_paise,
    is_published = EXCLUDED.is_published,
    primary_image_url = EXCLUDED.primary_image_url,
    recommended_rank = EXCLUDED.recommended_rank,
    overview_paragraphs = EXCLUDED.overview_paragraphs,
    what_it_does = EXCLUDED.what_it_does,
    technical_specs = EXCLUDED.technical_specs,
    comparison_features = EXCLUDED.comparison_features,
    delivery_summary = EXCLUDED.delivery_summary,
    security_notice = EXCLUDED.security_notice,
    requirements = EXCLUDED.requirements,
    compatibility = EXCLUDED.compatibility,
    exclusions = EXCLUDED.exclusions,
    customization_summary = EXCLUDED.customization_summary;

-- Seed package editions cleanly (delete & insert idempotently by fixed UUIDs)
INSERT INTO public.project_packages (
    id,
    project_id,
    name,
    edition_rank,
    price_paise,
    short_description,
    deliverables,
    free_revisions,
    revision_window_days,
    support_days,
    is_available,
    stock_status,
    delivery_estimate,
    support_summary,
    allowed_delivery_methods,
    delivery_fees_paise,
    feature_matrix,
    footnote
)
VALUES
    -- ESP32 Smart Irrigation Controller (Pro, Elite, Ultimate)
    (
        '11000001-0000-4000-8000-000000000001',
        'PRJ-IRR-01',
        'Pro',
        1,
        249900,
        'Verified firmware source files and essential wiring documentation for independent lab setup.',
        ARRAY['Source files', 'Setup documentation', 'Implementation guidance'],
        1,
        14,
        14,
        true,
        'in_stock',
        'Instant digital access',
        '14 days email setup support + 1 included code revision within 14 days.',
        ARRAY['digital']::TEXT[],
        '{"digital": 0}'::jsonb,
        '{"sourceFiles": true, "setupDocs": true, "implementationGuidance": true, "componentGuide": false, "customizationNotes": false, "optionalHardware": false}'::jsonb,
        NULL
    ),
    (
        '11000001-0000-4000-8000-000000000002',
        'PRJ-IRR-01',
        'Elite',
        2,
        449900,
        'Complete source repository, component sourcing BOM, adaptation notes, and optional tested hardware dispatch.',
        ARRAY['Source files', 'Setup documentation', 'Implementation guidance', 'Component selection guide', 'Application customization notes'],
        2,
        21,
        30,
        true,
        'in_stock',
        'Digital: instant · Hardware kit: 3–5 business days',
        '30 days technical support + 2 included threshold/board adaptations within 21 days.',
        ARRAY['digital', 'hybrid']::TEXT[],
        '{"digital": 0, "hybrid": 240000}'::jsonb,
        '{"sourceFiles": true, "setupDocs": true, "implementationGuidance": true, "componentGuide": true, "customizationNotes": true, "optionalHardware": "Optional"}'::jsonb,
        '*Hardware is provided for a standard configuration. Final components may vary based on availability.'
    ),
    (
        '11000001-0000-4000-8000-000000000003',
        'PRJ-IRR-01',
        'Ultimate',
        3,
        799900,
        'Full software deliverables plus pre-tested ESP32 hardware kit, calibration session, and extended engineer support.',
        ARRAY['Source files', 'Setup documentation', 'Implementation guidance', 'Component selection guide', 'Application customization notes', 'Pre-tested ESP32 & sensor hardware kit*'],
        3,
        30,
        45,
        true,
        'in_stock',
        'Digital: instant · Hardware dispatch within 48 hours',
        '45 days priority engineering support + live commissioning walkthrough + 3 included revisions.',
        ARRAY['hybrid', 'physical_kit']::TEXT[],
        '{"hybrid": 0, "physical_kit": 0}'::jsonb,
        '{"sourceFiles": true, "setupDocs": true, "implementationGuidance": true, "componentGuide": true, "customizationNotes": true, "optionalHardware": "Included*"}'::jsonb,
        '*Hardware is provided for a standard configuration. Final components may vary based on availability.'
    ),
    -- ESP32 Weather Monitoring Station (Pro, Elite, Ultimate)
    (
        '12000002-0000-4000-8000-000000000001',
        'PRJ-WTH-02',
        'Pro',
        1,
        219900,
        'Tested ESP32 sensor firmware and wiring diagram for desktop weather node verification.',
        ARRAY['Source files', 'Setup documentation'],
        1,
        14,
        14,
        true,
        'in_stock',
        'Instant digital access',
        '14 days digital setup guidance.',
        ARRAY['digital']::TEXT[],
        '{"digital": 0}'::jsonb,
        '{"sourceFiles": true, "setupDocs": true, "implementationGuidance": false, "optionalHardware": false}'::jsonb,
        NULL
    ),
    (
        '12000002-0000-4000-8000-000000000002',
        'PRJ-WTH-02',
        'Elite',
        2,
        389900,
        'Includes MQTT dashboard compose configuration, calibration guide, and optional hardware add-on.',
        ARRAY['Source files', 'Setup documentation', 'Implementation guidance'],
        2,
        21,
        30,
        true,
        'in_stock',
        'Digital: instant · Optional kit: 3–5 business days',
        '30 days technical support + dashboard walk-through.',
        ARRAY['digital', 'hybrid']::TEXT[],
        '{"digital": 0, "hybrid": 210000}'::jsonb,
        '{"sourceFiles": true, "setupDocs": true, "implementationGuidance": true, "optionalHardware": "Optional"}'::jsonb,
        NULL
    ),
    (
        '12000002-0000-4000-8000-000000000003',
        'PRJ-WTH-02',
        'Ultimate',
        3,
        699900,
        'Complete hardware kit shipped bench-tested alongside firmware and live engineering bring-up.',
        ARRAY['Source files', 'Setup documentation', 'Implementation guidance', 'Bench-tested BME280 hardware kit'],
        3,
        30,
        45,
        true,
        'limited',
        'Hardware dispatch within 3–4 business days',
        '45 days priority support + 3 revisions.',
        ARRAY['hybrid', 'physical_kit']::TEXT[],
        '{"hybrid": 0, "physical_kit": 0}'::jsonb,
        '{"sourceFiles": true, "setupDocs": true, "implementationGuidance": true, "optionalHardware": "Included*"}'::jsonb,
        '*Hardware ships tested prior to courier dispatch.'
    ),
    -- Smart Greenhouse Monitoring System (Pro, Elite only — validates subset package project)
    (
        '13000003-0000-4000-8000-000000000001',
        'PRJ-GRN-03',
        'Pro',
        1,
        279900,
        'Core firmware & hysteresis relay logic for single-bay greenhouse control.',
        ARRAY['Source files', 'Setup documentation'],
        1,
        14,
        14,
        true,
        'in_stock',
        'Instant digital access',
        '14 days setup Q&A support.',
        ARRAY['digital']::TEXT[],
        '{"digital": 0}'::jsonb,
        '{"sourceFiles": true, "setupDocs": true, "implementationGuidance": false, "customizationNotes": false}'::jsonb,
        NULL
    ),
    (
        '13000003-0000-4000-8000-000000000002',
        'PRJ-GRN-03',
        'Elite',
        2,
        489900,
        'Full source + live WebSocket UI + VPD tuning documentation and engineering walkthrough.',
        ARRAY['Source files', 'Setup documentation', 'Implementation guidance', 'VPD calibration guide'],
        2,
        30,
        30,
        true,
        'in_stock',
        'Instant digital access',
        '30 days technical assistance + 2 threshold revisions.',
        ARRAY['digital']::TEXT[],
        '{"digital": 0}'::jsonb,
        '{"sourceFiles": true, "setupDocs": true, "implementationGuidance": true, "customizationNotes": true}'::jsonb,
        NULL
    ),
    -- IoT Water Level Monitoring System (Pro available, Elite temporarily out_of_stock, Ultimate available)
    (
        '14000004-0000-4000-8000-000000000001',
        'PRJ-WTR-04',
        'Pro',
        1,
        199900,
        'Digital firmware and sealed ultrasonic calibration guide.',
        ARRAY['Source files', 'Setup documentation'],
        1,
        14,
        14,
        true,
        'in_stock',
        'Instant digital access',
        '14 days standard email assistance.',
        ARRAY['digital']::TEXT[],
        '{"digital": 0}'::jsonb,
        '{"sourceFiles": true, "setupDocs": true, "implementationGuidance": false, "optionalHardware": false}'::jsonb,
        NULL
    ),
    (
        '14000004-0000-4000-8000-000000000002',
        'PRJ-WTR-04',
        'Elite',
        2,
        349900,
        'Currently restocking ultrasonic transducer batches.',
        ARRAY['Source files', 'Setup documentation', 'Implementation guidance'],
        2,
        21,
        30,
        false,
        'out_of_stock',
        'Temporarily unavailable',
        '30 days technical support when in stock.',
        ARRAY['digital', 'hybrid']::TEXT[],
        '{"digital": 0, "hybrid": 180000}'::jsonb,
        '{"sourceFiles": true, "setupDocs": true, "implementationGuidance": true, "optionalHardware": "Optional"}'::jsonb,
        NULL
    ),
    (
        '14000004-0000-4000-8000-000000000003',
        'PRJ-WTR-04',
        'Ultimate',
        3,
        649900,
        'Digital build package with verified transducer enclosure kit.',
        ARRAY['Source files', 'Setup documentation', 'Implementation guidance', 'Waterproof JSN-SR04T kit*'],
        2,
        30,
        45,
        true,
        'limited',
        'Hardware dispatch within 3 business days',
        '45 days bench commissioning assistance.',
        ARRAY['hybrid']::TEXT[],
        '{"hybrid": 0}'::jsonb,
        '{"sourceFiles": true, "setupDocs": true, "implementationGuidance": true, "optionalHardware": "Included*"}'::jsonb,
        '*Verified transducer batch reserved for Ultimate bundles.'
    ),
    -- Autonomous Rover (Pro, Elite, Ultimate)
    (
        '15000005-0000-4000-8000-000000000001',
        'PRJ-RVR-05',
        'Pro',
        1,
        299900,
        'Modular PID steering source code, wiring schematic, and DXF cut drawings.',
        ARRAY['Source files', 'Setup documentation', 'Chassis DXF drawings'],
        1,
        14,
        14,
        true,
        'in_stock',
        'Instant digital access',
        '14 days PID tuning Q&A.',
        ARRAY['digital']::TEXT[],
        '{"digital": 0}'::jsonb,
        '{"sourceFiles": true, "setupDocs": true, "implementationGuidance": false, "optionalHardware": false}'::jsonb,
        NULL
    ),
    (
        '15000005-0000-4000-8000-000000000002',
        'PRJ-RVR-05',
        'Elite',
        2,
        549900,
        'Includes live serial gain tuner, obstacle detour state machine, and optional chassis hardware.',
        ARRAY['Source files', 'Setup documentation', 'Implementation guidance', 'Gain tuning workbook'],
        2,
        21,
        30,
        true,
        'in_stock',
        'Digital: instant · Hardware kit: 4–6 business days',
        '30 days technical support + gain tuning session.',
        ARRAY['digital', 'hybrid']::TEXT[],
        '{"digital": 0, "hybrid": 320000}'::jsonb,
        '{"sourceFiles": true, "setupDocs": true, "implementationGuidance": true, "optionalHardware": "Optional"}'::jsonb,
        NULL
    ),
    (
        '15000005-0000-4000-8000-000000000003',
        'PRJ-RVR-05',
        'Ultimate',
        3,
        899900,
        'Complete rover kit with pre-calibrated IR sensor array, motors, chassis, and full firmware.',
        ARRAY['Source files', 'Setup documentation', 'Implementation guidance', 'Bench-tested rover hardware kit*'],
        3,
        30,
        45,
        true,
        'in_stock',
        'Digital: instant · Hardware dispatch within 48 hours',
        '45 days priority robotics support.',
        ARRAY['hybrid', 'physical_kit']::TEXT[],
        '{"hybrid": 0, "physical_kit": 0}'::jsonb,
        '{"sourceFiles": true, "setupDocs": true, "implementationGuidance": true, "optionalHardware": "Included*"}'::jsonb,
        '*Hardware excludes Li-ion cells due to courier regulation.'
    )
ON CONFLICT (id) DO UPDATE
SET
    name = EXCLUDED.name,
    edition_rank = EXCLUDED.edition_rank,
    price_paise = EXCLUDED.price_paise,
    short_description = EXCLUDED.short_description,
    deliverables = EXCLUDED.deliverables,
    free_revisions = EXCLUDED.free_revisions,
    revision_window_days = EXCLUDED.revision_window_days,
    support_days = EXCLUDED.support_days,
    is_available = EXCLUDED.is_available,
    stock_status = EXCLUDED.stock_status,
    delivery_estimate = EXCLUDED.delivery_estimate,
    support_summary = EXCLUDED.support_summary,
    allowed_delivery_methods = EXCLUDED.allowed_delivery_methods,
    delivery_fees_paise = EXCLUDED.delivery_fees_paise,
    feature_matrix = EXCLUDED.feature_matrix,
    footnote = EXCLUDED.footnote;

-- Seed project gallery media
INSERT INTO public.project_media (id, project_id, image_url, alt_text, caption, sort_order, is_primary)
VALUES
    ('21000001-0000-4000-8000-000000000001', 'PRJ-IRR-01', '/projects/embedded-weather-station.jpg', 'ESP32 smart irrigation hardware controller connected to soil moisture probe on soil tray', 'Controller and moisture probe bench assembly', 1, true),
    ('21000001-0000-4000-8000-000000000002', 'PRJ-IRR-01', '/workbench/engineering-workbench.jpg', 'Close-up of ESP32 microcontroller module and relay actuation stage on engineering workbench', 'Relay driver and ESP32 development module close-up', 2, false),
    ('21000001-0000-4000-8000-000000000003', 'PRJ-IRR-01', '/projects/iot-smart-energy-monitor.jpg', 'Real-time local telemetry dashboard wiring and power instrumentation test setup', 'Sensor instrumentation and power check', 3, false),
    ('21000001-0000-4000-8000-000000000004', 'PRJ-IRR-01', '/workbench/engineering-hardware.png', 'Included kit assembly components and connector layout overview', 'Hardware kit component overview', 4, false),
    ('22000002-0000-4000-8000-000000000001', 'PRJ-WTH-02', '/projects/embedded-weather-station.jpg', 'ESP32 weather monitoring station field node with environmental sensors', 'Outdoor sensor node', 1, true),
    ('22000002-0000-4000-8000-000000000002', 'PRJ-WTH-02', '/workbench/engineering-workbench.jpg', 'BME280 environmental sensor wiring harness on breadboard workbench', 'Sensor wiring close-up', 2, false),
    ('22000002-0000-4000-8000-000000000003', 'PRJ-WTH-02', '/projects/iot-smart-energy-monitor.jpg', 'Local telemetry readout and supply voltage validation rig', 'Telemetry benchmark test', 3, false),
    ('22000002-0000-4000-8000-000000000004', 'PRJ-WTH-02', '/workbench/engineering-hardware.png', 'Packaged ESP32 kit components prior to dispatch', 'Packaged development hardware', 4, false),
    ('23000003-0000-4000-8000-000000000001', 'PRJ-GRN-03', '/projects/iot-smart-energy-monitor.jpg', 'Smart greenhouse monitoring enclosure and environmental instrumentation unit', 'Greenhouse controller unit', 1, true),
    ('24000004-0000-4000-8000-000000000001', 'PRJ-WTR-04', '/projects/iot-smart-energy-monitor.jpg', 'Ultrasonic water level monitoring transducer and controller enclosure', 'Tank telemetry controller', 1, true),
    ('25000005-0000-4000-8000-000000000001', 'PRJ-RVR-05', '/projects/autonomous-line-follower-robot.jpg', 'Autonomous differential-drive rover with ultrasonic rangefinder and motor driver stack', 'Rover assembly', 1, true)
ON CONFLICT (id) DO UPDATE
SET
    image_url = EXCLUDED.image_url,
    alt_text = EXCLUDED.alt_text,
    caption = EXCLUDED.caption,
    sort_order = EXCLUDED.sort_order,
    is_primary = EXCLUDED.is_primary;

-- Seed project FAQs
INSERT INTO public.project_faqs (id, project_id, question, answer, sort_order)
VALUES
    ('31000001-0000-4000-8000-000000000001', 'PRJ-IRR-01', 'What is the difference between Pro, Elite and Ultimate editions?', 'Pro includes verified source firmware and setup documentation for self-sourced labs. Elite adds our component selection BOM, customization notes, extended support, and optional hardware shipping. Ultimate bundles pre-tested ESP32 hardware alongside priority commissioning support.', 1),
    ('31000001-0000-4000-8000-000000000002', 'PRJ-IRR-01', 'Do I get the source code with the project?', 'Yes. All three editions (Pro, Elite, and Ultimate) grant instant access after confirmed payment to complete commented C++ firmware and local Wi-Fi dashboard assets inside your protected buyer workspace.', 2),
    ('31000001-0000-4000-8000-000000000003', 'PRJ-IRR-01', 'Can I get the hardware along with the project?', 'Yes. Choose Elite with Digital deliverables + Hardware kit, or select Ultimate where bench-tested hardware components are included by default.', 3),
    ('31000001-0000-4000-8000-000000000004', 'PRJ-IRR-01', 'Can I customize this project for my specific use case?', 'Every Elite and Ultimate order includes code-level configuration guidance, and our engineering team also builds multi-zone valve expansions, solar MPPT nodes, or MQTT brokers via Request Customization.', 4),
    ('31000001-0000-4000-8000-000000000005', 'PRJ-IRR-01', 'What kind of support is provided after purchase?', 'Support windows depend on your chosen edition (14 days for Pro, 30 days for Elite, 45 days for Ultimate) and cover flashing troubleshooting, pin verification, and threshold calibration.', 5),
    ('32000002-0000-4000-8000-000000000001', 'PRJ-WTH-02', 'Does it work offline on a local router without internet?', 'Yes. MQTT and HTTP telemetry endpoints bind cleanly to your local LAN IP address with zero mandatory cloud dependency.', 1),
    ('33000003-0000-4000-8000-000000000001', 'PRJ-GRN-03', 'Why are only Pro and Elite listed for this project?', 'Smart Greenhouse Monitoring System is currently maintained as software/firmware editions so labs can pair it directly with their existing 24V greenhouse switchgear.', 1),
    ('34000004-0000-4000-8000-000000000001', 'PRJ-WTR-04', 'Why is Elite temporarily unavailable?', 'Dedicated midrange sensor kit inventory for Elite is awaiting batch QA; Pro digital access and Ultimate turnkey kits remain available immediately.', 1),
    ('35000005-0000-4000-8000-000000000001', 'PRJ-RVR-05', 'Are laser-cut chassis CAD drawings included in Pro?', 'Yes, DXF files for standard 3mm acrylic top and bottom plates are bundled across Pro, Elite, and Ultimate editions.', 1)
ON CONFLICT (id) DO UPDATE
SET
    question = EXCLUDED.question,
    answer = EXCLUDED.answer,
    sort_order = EXCLUDED.sort_order;

-- Seed protected deliverable metadata (object paths stay inside private schema only)
INSERT INTO public.project_deliverable_files (id, project_id, edition_name, file_label, file_kind, file_size_bytes, is_active)
VALUES
    ('df100001-0000-4000-8000-000000000001', 'PRJ-IRR-01', 'Pro', 'ESP32 Firmware Source & Wiring Schematics (Pro ZIP)', 'source_code', 2457600, true),
    ('df100001-0000-4000-8000-000000000002', 'PRJ-IRR-01', 'Elite', 'Component Selection BOM & Calibration Workbook (PDF)', 'bom', 1048576, true),
    ('df100001-0000-4000-8000-000000000003', 'PRJ-IRR-01', 'Ultimate', 'Turnkey Field Enclosure CAD & Commissioning Checklist (ZIP)', 'cad_files', 4194304, true),
    ('df100002-0000-4000-8000-000000000001', 'PRJ-WTH-02', 'Pro', 'Weather Node Firmware & Schematic Package (ZIP)', 'source_code', 1835008, true),
    ('df100003-0000-4000-8000-000000000001', 'PRJ-GRN-03', 'Pro', 'Greenhouse Controller Source & Schematics (ZIP)', 'source_code', 3145728, true),
    ('df100005-0000-4000-8000-000000000001', 'PRJ-RVR-05', 'Pro', 'Rover PID Firmware & Acrylic Chassis DXF Bundle (ZIP)', 'bundle', 3670016, true)
ON CONFLICT (id) DO UPDATE
SET
    file_label = EXCLUDED.file_label,
    file_kind = EXCLUDED.file_kind,
    file_size_bytes = EXCLUDED.file_size_bytes,
    is_active = EXCLUDED.is_active;

INSERT INTO private.project_deliverable_objects (deliverable_id, object_path)
VALUES
    ('df100001-0000-4000-8000-000000000001', 'projects/esp32-smart-irrigation-controller/pro-firmware-schematics.zip'),
    ('df100001-0000-4000-8000-000000000002', 'projects/esp32-smart-irrigation-controller/elite-bom-calibration.pdf'),
    ('df100001-0000-4000-8000-000000000003', 'projects/esp32-smart-irrigation-controller/ultimate-cad-commissioning.zip'),
    ('df100002-0000-4000-8000-000000000001', 'projects/esp32-weather-monitoring-station/pro-firmware-schematic.zip'),
    ('df100003-0000-4000-8000-000000000001', 'projects/smart-greenhouse-monitoring-system/pro-source-schematics.zip'),
    ('df100005-0000-4000-8000-000000000001', 'projects/autonomous-line-follower-robot/pro-pid-cad-bundle.zip')
ON CONFLICT (deliverable_id) DO UPDATE
SET object_path = EXCLUDED.object_path;
