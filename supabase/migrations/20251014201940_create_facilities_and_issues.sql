/*
  # Facility Maintenance Issue Reporting System

  ## Overview
  Complete database schema for a maintenance issue reporting application that allows
  users to report issues by selecting facilities, floors, rooms, and uploading photos.

  ## New Tables

  ### 1. `facilities`
  Represents buildings or facilities where issues can be reported
  - `id` (uuid, primary key) - Unique facility identifier
  - `name` (text) - Facility name (e.g., "Building A", "Main Office")
  - `address` (text, optional) - Physical address
  - `created_at` (timestamptz) - Creation timestamp

  ### 2. `floors`
  Represents floors within facilities
  - `id` (uuid, primary key) - Unique floor identifier
  - `facility_id` (uuid, foreign key) - Reference to parent facility
  - `name` (text) - Floor name (e.g., "Ground Floor", "1st Floor")
  - `floor_number` (integer) - Numerical floor level for sorting
  - `created_at` (timestamptz) - Creation timestamp

  ### 3. `rooms`
  Represents rooms within floors
  - `id` (uuid, primary key) - Unique room identifier
  - `floor_id` (uuid, foreign key) - Reference to parent floor
  - `name` (text) - Room name/number (e.g., "Room 101", "Conference Room A")
  - `created_at` (timestamptz) - Creation timestamp

  ### 4. `issues`
  Maintenance issue reports submitted by users
  - `id` (uuid, primary key) - Unique issue identifier
  - `room_id` (uuid, foreign key) - Reference to room where issue exists
  - `description` (text) - Detailed issue description
  - `photo_url` (text, optional) - URL to uploaded photo
  - `status` (text) - Issue status: 'open', 'in_progress', 'resolved', 'closed'
  - `reported_by` (text) - Name/identifier of person reporting
  - `created_at` (timestamptz) - Report submission timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ## Security

  ### Row Level Security (RLS)
  All tables have RLS enabled with public read access for this demo application.
  In production, these policies should be restricted based on authentication.

  ### Policies Created
  - Public read access (SELECT) for all tables - allows anyone to view data
  - Public write access (INSERT) for issues table - allows anyone to report issues
  - Public write access (INSERT, UPDATE, DELETE) for facilities, floors, rooms - for demo purposes

  ## Important Notes

  1. **Data Safety**: All CREATE statements use IF NOT EXISTS to prevent errors
  2. **Referential Integrity**: Foreign keys ensure data consistency
  3. **Indexing**: Indexes on foreign keys for query performance
  4. **Default Values**: Status defaults to 'open', timestamps auto-populate
  5. **Cascading**: Deleting a facility cascades to floors, rooms, and issues
*/

-- Create facilities table
CREATE TABLE IF NOT EXISTS facilities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text,
  created_at timestamptz DEFAULT now()
);

-- Create floors table
CREATE TABLE IF NOT EXISTS floors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  facility_id uuid NOT NULL REFERENCES facilities(id) ON DELETE CASCADE,
  name text NOT NULL,
  floor_number integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create rooms table
CREATE TABLE IF NOT EXISTS rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  floor_id uuid NOT NULL REFERENCES floors(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create issues table
CREATE TABLE IF NOT EXISTS issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  description text NOT NULL,
  photo_url text,
  status text DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  reported_by text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_floors_facility_id ON floors(facility_id);
CREATE INDEX IF NOT EXISTS idx_rooms_floor_id ON rooms(floor_id);
CREATE INDEX IF NOT EXISTS idx_issues_room_id ON issues(room_id);
CREATE INDEX IF NOT EXISTS idx_issues_status ON issues(status);

-- Enable Row Level Security
ALTER TABLE facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE floors ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE issues ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (suitable for demo)
-- In production, restrict these based on authentication

-- Facilities policies
CREATE POLICY "Anyone can view facilities"
  ON facilities FOR SELECT
  USING (true);

CREATE POLICY "Anyone can manage facilities"
  ON facilities FOR ALL
  USING (true)
  WITH CHECK (true);

-- Floors policies
CREATE POLICY "Anyone can view floors"
  ON floors FOR SELECT
  USING (true);

CREATE POLICY "Anyone can manage floors"
  ON floors FOR ALL
  USING (true)
  WITH CHECK (true);

-- Rooms policies
CREATE POLICY "Anyone can view rooms"
  ON rooms FOR SELECT
  USING (true);

CREATE POLICY "Anyone can manage rooms"
  ON rooms FOR ALL
  USING (true)
  WITH CHECK (true);

-- Issues policies
CREATE POLICY "Anyone can view issues"
  ON issues FOR SELECT
  USING (true);

CREATE POLICY "Anyone can report issues"
  ON issues FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update issues"
  ON issues FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Insert sample data for demonstration
INSERT INTO facilities (name, address) VALUES
  ('Budynek A', 'ul. Główna 1, Warszawa'),
  ('Budynek B', 'ul. Główna 2, Warszawa')
ON CONFLICT DO NOTHING;

-- Get facility IDs for sample data
DO $$
DECLARE
  facility_a_id uuid;
  facility_b_id uuid;
  floor_a1_id uuid;
  floor_a2_id uuid;
  floor_b1_id uuid;
BEGIN
  -- Get facility IDs
  SELECT id INTO facility_a_id FROM facilities WHERE name = 'Budynek A' LIMIT 1;
  SELECT id INTO facility_b_id FROM facilities WHERE name = 'Budynek B' LIMIT 1;
  
  -- Insert floors for Facility A
  INSERT INTO floors (facility_id, name, floor_number) VALUES
    (facility_a_id, 'Parter', 0),
    (facility_a_id, 'Piętro 1', 1),
    (facility_a_id, 'Piętro 2', 2)
  ON CONFLICT DO NOTHING;
  
  -- Insert floors for Facility B
  INSERT INTO floors (facility_id, name, floor_number) VALUES
    (facility_b_id, 'Parter', 0),
    (facility_b_id, 'Piętro 1', 1)
  ON CONFLICT DO NOTHING;
  
  -- Get floor IDs
  SELECT id INTO floor_a1_id FROM floors WHERE facility_id = facility_a_id AND floor_number = 0 LIMIT 1;
  SELECT id INTO floor_a2_id FROM floors WHERE facility_id = facility_a_id AND floor_number = 1 LIMIT 1;
  SELECT id INTO floor_b1_id FROM floors WHERE facility_id = facility_b_id AND floor_number = 0 LIMIT 1;
  
  -- Insert rooms for Facility A - Ground Floor
  INSERT INTO rooms (floor_id, name) VALUES
    (floor_a1_id, 'Recepcja'),
    (floor_a1_id, 'Sala konferencyjna A'),
    (floor_a1_id, 'Toaleta damska'),
    (floor_a1_id, 'Toaleta męska')
  ON CONFLICT DO NOTHING;
  
  -- Insert rooms for Facility A - Floor 1
  INSERT INTO rooms (floor_id, name) VALUES
    (floor_a2_id, 'Biuro 101'),
    (floor_a2_id, 'Biuro 102'),
    (floor_a2_id, 'Kuchnia')
  ON CONFLICT DO NOTHING;
  
  -- Insert rooms for Facility B - Ground Floor
  INSERT INTO rooms (floor_id, name) VALUES
    (floor_b1_id, 'Magazyn'),
    (floor_b1_id, 'Warsztat')
  ON CONFLICT DO NOTHING;
END $$;