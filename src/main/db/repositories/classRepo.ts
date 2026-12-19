// src/main/db/repositories/classRepo.ts
import { db } from '../../config/db'
import { randomUUID } from 'crypto'
import ExcelJS from 'exceljs';

export interface ClassRow {
  _id: string
  schoolId: string
  name: string
  order: number
  hasSections: number
  classTeacherId: string
  createdAt: number
  updatedAt: number
}

export interface ClassCreateInput {
  schoolId: string
  name: string
  order?: number
  hasSections?: boolean
  classTeacherId?: string[]
}

export interface ClassUpdateInput {
  name?: string
  order?: number
  hasSections?: boolean
}

export interface ClassOutput {
  _id: string
  schoolId: string
  name: string
  order: number
  hasSections: boolean
  classTeacherId: string[]
  createdAt: number
  updatedAt: number
}

export interface ImportSummary {
  classesCreated: number;
  classesUpdated: number;
  sectionsCreated: number;
  sectionsUpdated: number;
}

function mapRow(row: ClassRow): ClassOutput {
  return {
    _id: row._id,
    schoolId: row.schoolId,
    name: row.name,
    order: row.order,
    hasSections: Boolean(row.hasSections),
    classTeacherId: row.classTeacherId ? JSON.parse(row.classTeacherId) : [],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  }
}

export const classRepo = {
  create(input: ClassCreateInput): ClassOutput {
    const _id = randomUUID()
    const now = Date.now()

    db.prepare(
      `
      INSERT INTO classes (
        _id, schoolId, name, "order", hasSections, classTeacherId, createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @name, @order, @hasSections, @classTeacherId, @createdAt, @updatedAt
      )
    `
    ).run({
      _id,
      schoolId: input.schoolId,
      name: input.name,
      order: input.order ?? 0,
      hasSections: input.hasSections === false ? 0 : 1,
      classTeacherId: JSON.stringify(input.classTeacherId ?? []),
      createdAt: now,
      updatedAt: now
    })

    return this.findById(_id) as ClassOutput
  },

  update(id: string, input: ClassUpdateInput): ClassOutput | null {
    const existing = db.prepare('SELECT * FROM classes WHERE _id = ?').get(id) as
      | ClassRow
      | undefined
    if (!existing) return null

    db.prepare(
      `
      UPDATE classes SET
        name = @name,
        "order" = @order,
        hasSections = @hasSections,
        updatedAt = @updatedAt
      WHERE _id = @_id
    `
    ).run({
      _id: id,
      name: input.name ?? existing.name,
      order: input.order ?? existing.order,
      hasSections:
        input.hasSections === undefined ? existing.hasSections : input.hasSections ? 1 : 0,
      updatedAt: Date.now()
    })

    return this.findById(id)
  },

  findById(id: string): ClassOutput | null {
    const row = db.prepare('SELECT * FROM classes WHERE _id = ?').get(id) as ClassRow | undefined
    return row ? mapRow(row) : null
  },

  findAll(schoolId: string): ClassOutput[] {
    const rows = db
      .prepare('SELECT * FROM classes WHERE schoolId = ? ORDER BY "order" ASC, name ASC')
      .all(schoolId) as ClassRow[]
    return rows.map(mapRow)
  },

  delete(id: string): boolean {
    const result = db.prepare('DELETE FROM classes WHERE _id = ?').run(id)
    return result.changes > 0
  },


  deleteWithSections(id: string): boolean {
    const txn = db.transaction((classId: string) => {
      db.prepare('DELETE FROM sections WHERE classId = ?').run(classId)
      return db.prepare('DELETE FROM classes WHERE _id = ?').run(classId)
    })
    const result = txn(id)
    return result.changes > 0
  },


  deleteAll(schoolId: string): number {
    const txn = db.transaction((sId: string) => {
      db.prepare(
        'DELETE FROM sections WHERE classId IN (SELECT _id FROM classes WHERE schoolId = ?)'
      ).run(sId)
      return db.prepare('DELETE FROM classes WHERE schoolId = ?').run(sId)
    })
    const result = txn(schoolId)
    return result.changes
  },


  async importClassesAndSectionsFromExcel(filePath: string, schoolId: string): Promise<ImportSummary> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      throw new Error('Excel worksheet is empty or not found');
    }


    // 0. Validate header row matches the expected export format
    const EXPECTED_HEADERS = [
      'Class Name',
      'Order',
      'Has Sections',
      'Section Name',
      'Room Number',
      'Capacity'
    ];

    const headerRow = worksheet.getRow(1);
    const actualHeaders = EXPECTED_HEADERS.map(
      (_, idx) => headerRow.getCell(idx + 1).value?.toString().trim() || ''
    );

    const isValidFormat = EXPECTED_HEADERS.every(
      (expected, idx) => actualHeaders[idx].toLowerCase() === expected.toLowerCase()
    );

    if (!isValidFormat) {
      throw new Error(
        `Invalid file format. Expected columns: ${EXPECTED_HEADERS.join(', ')}. Upload the proper exported class excel file`
      );
    }

    // 1. Prepared statements for classes
    const findClassStmt = db.prepare(`
      SELECT _id FROM classes 
      WHERE schoolId = ? AND LOWER(name) = LOWER(?)
    `);

    const insertClassStmt = db.prepare(`
      INSERT INTO classes (_id, schoolId, name, "order", hasSections, classTeacherId, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, '[]', ?, ?)
    `);

    const updateClassStmt = db.prepare(`
      UPDATE classes 
      SET "order" = ?, hasSections = ?, updatedAt = ? 
      WHERE _id = ?
    `);

    // 2. Prepared statements for sections
    const findSectionStmt = db.prepare(`
      SELECT _id FROM sections 
      WHERE classId = ? AND LOWER(name) = LOWER(?)
    `);

    const insertSectionStmt = db.prepare(`
      INSERT INTO sections (_id, schoolId, classId, name, classTeacherId, roomNumber, capacity, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, '[]', ?, ?, ?, ?)
    `);

    const updateSectionStmt = db.prepare(`
      UPDATE sections 
      SET roomNumber = ?, capacity = ?, updatedAt = ? 
      WHERE _id = ?
    `);

    // In-memory cache to prevent redundant queries within the loop
    const classCache = new Map<string, string>();

    let classesCreated = 0;
    let classesUpdated = 0;
    let sectionsCreated = 0;
    let sectionsUpdated = 0;

    // 3. Run all rows inside an atomic transaction
    const executeImport = db.transaction(() => {
      worksheet.eachRow((row, rowNumber) => {
        // Skip header row
        if (rowNumber === 1) return;

        const rawClassName = row.getCell(1).value?.toString().trim();
        if (!rawClassName) return; // Ignore blank lines

        // Parse class columns
        const rawOrder = Number(row.getCell(2).value) || 0;
        const rawHasSections = row.getCell(3).value?.toString().trim().toUpperCase();
        const hasSections = rawHasSections === 'NO' || rawHasSections === '0' || rawHasSections === 'FALSE' ? 0 : 1;

        // Parse section columns
        const sectionName = row.getCell(4).value?.toString().trim() || '';
        const rawRoomNumber = row.getCell(5).value?.toString().trim();
        const roomNumber = rawRoomNumber ? rawRoomNumber : null;

        const rawCapacity = row.getCell(6).value;
        const capacity = rawCapacity !== null && rawCapacity !== undefined && rawCapacity !== ''
          ? Number(rawCapacity)
          : null;

        const classKey = rawClassName.toLowerCase();
        const now = Date.now();
        let classId = classCache.get(classKey);

        // --- Handle Class ---
        if (!classId) {
          const existingClass = findClassStmt.get(schoolId, rawClassName) as { _id: string } | undefined;

          if (existingClass) {
            classId = existingClass._id;
            updateClassStmt.run(rawOrder, hasSections, now, classId);
            classesUpdated++;
          } else {
            classId = crypto.randomUUID();
            insertClassStmt.run(classId, schoolId, rawClassName, rawOrder, hasSections, now, now);
            classesCreated++;
          }
          classCache.set(classKey, classId);
        }

        // --- Handle Section (if section name exists on this row) ---
        if (sectionName) {
          const existingSection = findSectionStmt.get(classId, sectionName) as { _id: string } | undefined;

          if (existingSection) {
            updateSectionStmt.run(roomNumber, capacity, now, existingSection._id);
            sectionsUpdated++;
          } else {
            const newSectionId = crypto.randomUUID();
            insertSectionStmt.run(
              newSectionId,
              schoolId,
              classId,
              sectionName,
              roomNumber,
              capacity,
              now,
              now
            );
            sectionsCreated++;
          }
        }
      });
    });

    executeImport();

    return {
      classesCreated,
      classesUpdated,
      sectionsCreated,
      sectionsUpdated,
    };
  },
}