// src/main/db/repositories/studentRepo.ts
import { db } from '../../config/db'
import { randomUUID } from 'crypto'
import { StoredFile } from '../../services/fileStorageService'


// Sub-objects for populated class & section
export interface PopulatedClass {
    _id: string
    name: string
    order?: number
    hasSections?: boolean
}

export interface PopulatedSection {
    _id: string
    name: string
    roomNumber?: string | null
    capacity?: number | null
}

export interface StudentRow {
    _id: string
    schoolId: string
    srId: string | null
    newOld: string | null
    studentName: string
    studentImage?: string | null
    currentClassId: string | null
    currentSectionId: string | null
    isActive: number
    clubs: string
    mandatory: string
    nonMandatory: string
    admissionRefId: string | null
    documents: string
    profileStatus: string
    createdAt: number
    updatedAt: number


    // Optional joined columns from classes table
    c_id?: string | null
    c_name?: string | null
    c_order?: number | null
    c_hasSections?: number | null

    // Optional joined columns from sections table
    sec_id?: string | null
    sec_name?: string | null
    sec_roomNumber?: string | null
    sec_capacity?: number | null
}


export interface StudentFilters {
    schoolId: string
    search?: string
    classId?: string
    sectionId?: string
    newOld?: string
    gender?: string
    bloodGroup?: string
    admissionNumber?: string
    admissionDate?: string
    rollNumber?: string
    mobileNumber?: string
}

export interface StudentMandatory {
    gender?: string | null
    dob?: string | null
    educationNumber?: string | null
    motherName?: string | null
    fatherName?: string | null
    guardianName?: string | null
    aadhaarNumber?: string | null
    aadhaarName?: string | null
    address?: string | null
    pincode?: string | null
    mobileNumber?: string | null
    alternateMobile?: string | null
    email?: string | null
    motherTongue?: string | null
    socialCategory?: string | null
    minorityGroup?: string | null
    bpl?: string | null
    aay?: string | null
    ews?: string | null
    cwsn?: string | null
    impairments?: string | null
    indian?: string | null
    outOfSchool?: string | null
    mainstreamedDate?: string | null
    disabilityCert?: string | null
    disabilityPercent?: string | null
    bloodGroup?: string | null
}

export interface StudentNonMandatory {
    facilitiesProvided?: string | null
    facilitiesForCWSN?: string | null
    screenedForSLD?: string | null
    sldType?: string | null
    screenedForASD?: string | null
    screenedForADHD?: string | null
    isGiftedOrTalented?: string | null
    participatedInCompetitions?: string | null
    participatedInActivities?: string | null
    canHandleDigitalDevices?: string | null
    heightInCm?: string | null
    weightInKg?: string | null
    distanceToSchool?: string | null
    parentEducationLevel?: string | null
    admissionNumber?: string | null
    admissionDate?: string | null
    rollNumber?: string | null
    mediumOfInstruction?: string | null
    languagesStudied?: string | null
    academicStream?: string | null
    subjectsStudied?: string | null
    statusInPreviousYear?: string | null
    gradeStudiedLastYear?: string | null
    enrolledUnder?: string | null
    previousResult?: string | null
    marksObtainedPercentage?: string | null
    daysAttendedLastYear?: string | null
}

export interface StudentCreateInput {
    schoolId: string
    srId?: string | null
    newOld?: string | null
    studentName: string
    studentImage?: StoredFile | null
    currentClassId?: string | null
    currentSectionId?: string | null
    isActive?: boolean
    clubs?: string[]
    mandatory?: StudentMandatory
    nonMandatory?: StudentNonMandatory
    admissionRefId?: string | null
    documents?: StoredFile[]
    profileStatus?: string
}

export interface StudentUpdateInput {
    srId?: string | null
    newOld?: string | null
    studentName?: string
    studentImage?: StoredFile | null
    currentClassId?: string | null
    currentSectionId?: string | null
    isActive?: boolean
    clubs?: string[]
    mandatory?: Partial<StudentMandatory>  // merged into existing, not replaced
    nonMandatory?: Partial<StudentNonMandatory>  // merged into existing, not replaced
    admissionRefId?: string | null
    documents?: StoredFile[]
    profileStatus?: string
}

export interface StudentOutput {
    _id: string
    schoolId: string
    srId: string | null
    newOld: string | null
    studentName: string
    studentImage?: StoredFile | null
    // currentClassId: string | null
    // currentSectionId: string | null

    currentClassId: PopulatedClass | null
    currentSectionId: PopulatedSection | null

    isActive: boolean
    clubs: string[]
    mandatory: StudentMandatory
    nonMandatory: StudentNonMandatory
    admissionRefId: string | null
    documents: StoredFile[]
    profileStatus: string
    createdAt: number
    updatedAt: number
}

// function mapRow(row: StudentRow): StudentOutput {
//     return {
//         _id: row._id,
//         schoolId: row.schoolId,
//         srId: row.srId,
//         newOld: row.newOld,
//         studentName: row.studentName,
//         // studentImage: row.studentImage ? JSON.parse(row.studentImage) : null,
//         studentImage: row.studentImage ? (JSON.parse(row.studentImage) as StoredFile) : null,

//         // currentClassId: row.currentClassId,
//         // currentSectionId: row.currentSectionId,

//         // 🌟 Populated Class Object
//     currentClassId: row.currentClassId
//       ? {
//           _id: row.c_id || row.currentClassId,
//           name: row.c_name || 'Unknown Class',
//           order: row.c_order ?? 0,
//           hasSections: Boolean(row.c_hasSections)
//         }
//       : null,

//     // 🌟 Populated Section Object
//     currentSectionId: row.currentSectionId
//       ? {
//           _id: row.sec_id || row.currentSectionId,
//           name: row.sec_name || '',
//           roomNumber: row.sec_roomNumber || null,
//           capacity: row.sec_capacity ?? null
//         }
//       : null,

//         isActive: Boolean(row.isActive),
//         clubs: row.clubs ? JSON.parse(row.clubs) : [],
//         mandatory: row.mandatory ? JSON.parse(row.mandatory) : {},
//         nonMandatory: row.nonMandatory ? JSON.parse(row.nonMandatory) : {},
//         admissionRefId: row.admissionRefId,
//         documents: row.documents ? JSON.parse(row.documents) : [],
//         profileStatus: row.profileStatus,
//         createdAt: row.createdAt,
//         updatedAt: row.updatedAt
//     }
// }



function mapRow(row: StudentRow): StudentOutput {
    // Construct populated class object if class exists
    const currentClassId: PopulatedClass | null = row.currentClassId
        ? {
            _id: row.c_id || row.currentClassId,
            name: row.c_name || 'Unknown Class',
            order: row.c_order ?? 0,
            hasSections: Boolean(row.c_hasSections)
        }
        : null

    // Construct populated section object if section exists
    const currentSectionId: PopulatedSection | null = row.currentSectionId
        ? {
            _id: row.sec_id || row.currentSectionId,
            name: row.sec_name || '',
            roomNumber: row.sec_roomNumber || null,
            capacity: row.sec_capacity ?? null
        }
        : null

    return {
        _id: row._id,
        schoolId: row.schoolId,
        srId: row.srId,
        newOld: row.newOld,
        studentName: row.studentName,
        studentImage: row.studentImage ? (JSON.parse(row.studentImage) as StoredFile) : null,

        // Populated objects for UI access
        currentClassId,
        currentSectionId,

        isActive: Boolean(row.isActive),
        clubs: row.clubs ? JSON.parse(row.clubs) : [],
        mandatory: row.mandatory ? JSON.parse(row.mandatory) : {},
        nonMandatory: row.nonMandatory ? JSON.parse(row.nonMandatory) : {},
        admissionRefId: row.admissionRefId,
        documents: row.documents ? JSON.parse(row.documents) : [],
        profileStatus: row.profileStatus,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt
    }
}

export const studentRepo = {
    create(input: StudentCreateInput): StudentOutput {
        const _id = randomUUID()
        const now = Date.now()

        db.prepare(
            `
      INSERT INTO students (
        _id, schoolId, srId, newOld, studentName, studentImage,
        currentClassId, currentSectionId, isActive, clubs,
        mandatory, nonMandatory, admissionRefId, documents, profileStatus,
        createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @srId, @newOld, @studentName, @studentImage,
        @currentClassId, @currentSectionId, @isActive, @clubs,
        @mandatory, @nonMandatory, @admissionRefId, @documents, @profileStatus,
        @createdAt, @updatedAt
      )
    `
        ).run({
            _id,
            schoolId: input.schoolId,
            srId: input.srId ?? null,
            newOld: input.newOld ?? null,
            studentName: input.studentName,
            studentImage: input.studentImage ? JSON.stringify(input.studentImage) : null,
            currentClassId: input.currentClassId ?? null,
            currentSectionId: input.currentSectionId ?? null,
            isActive: input.isActive ? 1 : 0,
            clubs: JSON.stringify(input.clubs ?? []),
            mandatory: JSON.stringify(input.mandatory ?? {}),
            nonMandatory: JSON.stringify(input.nonMandatory ?? {}),
            admissionRefId: input.admissionRefId ?? null,
            documents: JSON.stringify(input.documents ?? []),
            profileStatus: input.profileStatus ?? 'created',
            createdAt: now,
            updatedAt: now
        })

        return this.findById(_id) as StudentOutput
    },

    update(id: string, input: StudentUpdateInput): StudentOutput | null {
        const existing = db.prepare('SELECT * FROM students WHERE _id = ?').get(id) as
            | StudentRow
            | undefined
        if (!existing) return null

        // Merge nested objects instead of replacing wholesale — so updating just
        // { mandatory: { bloodGroup: "O+" } } doesn't wipe out other mandatory fields
        const existingMandatory = existing.mandatory ? JSON.parse(existing.mandatory) : {}
        const existingNonMandatory = existing.nonMandatory ? JSON.parse(existing.nonMandatory) : {}

        const mergedMandatory = input.mandatory
            ? { ...existingMandatory, ...input.mandatory }
            : existingMandatory
        const mergedNonMandatory = input.nonMandatory
            ? { ...existingNonMandatory, ...input.nonMandatory }
            : existingNonMandatory

        db.prepare(
            `
      UPDATE students SET
        srId = @srId,
        newOld = @newOld,
        studentName = @studentName,
        studentImage = @studentImage,
        currentClassId = @currentClassId,
        currentSectionId = @currentSectionId,
        isActive = @isActive,
        clubs = @clubs,
        mandatory = @mandatory,
        nonMandatory = @nonMandatory,
        admissionRefId = @admissionRefId,
        documents = @documents,
        profileStatus = @profileStatus,
        updatedAt = @updatedAt
      WHERE _id = @_id
    `
        ).run({
            _id: id,
            srId: input.srId !== undefined ? input.srId : existing.srId,
            newOld: input.newOld !== undefined ? input.newOld : existing.newOld,
            studentName: input.studentName ?? existing.studentName,
            studentImage: input.studentImage
                ? JSON.stringify(input.studentImage)
                : existing.studentImage,
            currentClassId:
                input.currentClassId !== undefined ? input.currentClassId : existing.currentClassId,
            currentSectionId:
                input.currentSectionId !== undefined
                    ? input.currentSectionId
                    : existing.currentSectionId,
            isActive: input.isActive !== undefined ? (input.isActive ? 1 : 0) : existing.isActive,
            clubs: input.clubs ? JSON.stringify(input.clubs) : existing.clubs,
            mandatory: JSON.stringify(mergedMandatory),
            nonMandatory: JSON.stringify(mergedNonMandatory),
            admissionRefId:
                input.admissionRefId !== undefined ? input.admissionRefId : existing.admissionRefId,
            documents: input.documents ? JSON.stringify(input.documents) : existing.documents,
            profileStatus: input.profileStatus ?? existing.profileStatus,
            updatedAt: Date.now()
        })

        return this.findById(id)
    },

    findById(id: string): StudentOutput | null {
        // const row = db.prepare('SELECT * FROM students WHERE _id = ?').get(id) as
        //     | StudentRow
        //     | undefined

        const row = db
            .prepare(`
      SELECT 
        s.*,
        c._id AS c_id,
        c.name AS c_name,
        c."order" AS c_order,
        c.hasSections AS c_hasSections,
        sec._id AS sec_id,
        sec.name AS sec_name,
        sec.roomNumber AS sec_roomNumber,
        sec.capacity AS sec_capacity
      FROM students s
      LEFT JOIN classes c ON s.currentClassId = c._id
      LEFT JOIN sections sec ON s.currentSectionId = sec._id
      WHERE s._id = ?
    `)
            .get(id) as any

        console.log("SQL JOIN DEBUG:", {
            studentId: row?._id,
            currentClassId: row?.currentClassId,
            c_name: row?.c_name,
            currentSectionId: row?.currentSectionId,
            sec_name: row?.sec_name
        });

        return row ? mapRow(row) : null
    },

    findBySrId(schoolId: string, srId: string): StudentOutput | null {
        const row = db
            .prepare('SELECT * FROM students WHERE schoolId = ? AND srId = ?')
            .get(schoolId, srId) as StudentRow | undefined
        return row ? mapRow(row) : null
    },

    findAll(schoolId: string): StudentOutput[] {
        const rows = db
            .prepare('SELECT * FROM students WHERE schoolId = ? ORDER BY studentName ASC')
            .all(schoolId) as StudentRow[]
        return rows.map(mapRow)
    },

    findByClass(classId: string, sectionId?: string): StudentOutput[] {
        if (sectionId) {
            const rows = db
                .prepare(
                    'SELECT * FROM students WHERE currentClassId = ? AND currentSectionId = ? ORDER BY studentName ASC'
                )
                .all(classId, sectionId) as StudentRow[]
            return rows.map(mapRow)
        }
        const rows = db
            .prepare('SELECT * FROM students WHERE currentClassId = ? ORDER BY studentName ASC')
            .all(classId) as StudentRow[]
        return rows.map(mapRow)
    },


    // add inside studentRepo object
    findAllFiltered(filters: StudentFilters): StudentOutput[] {
        const conditions: string[] = ['schoolId = @schoolId']
        const params: Record<string, unknown> = { schoolId: filters.schoolId }

        if (filters.classId) {
            conditions.push('currentClassId = @classId')
            params.classId = filters.classId
        }
        if (filters.sectionId) {
            conditions.push('currentSectionId = @sectionId')
            params.sectionId = filters.sectionId
        }
        if (filters.search) {
            conditions.push('(studentName LIKE @search OR srId LIKE @search)')
            params.search = `%${filters.search}%`
        }
        if (filters.newOld) {
            conditions.push('newOld = @newOld')
            params.newOld = filters.newOld
        }
        // mandatory/nonMandatory are JSON columns — better-sqlite3 ships with SQLite's JSON1
        // extension enabled, so json_extract works out of the box.
        if (filters.gender) {
            conditions.push("json_extract(mandatory, '$.gender') = @gender")
            params.gender = filters.gender
        }
        if (filters.bloodGroup) {
            conditions.push("json_extract(mandatory, '$.bloodGroup') = @bloodGroup")
            params.bloodGroup = filters.bloodGroup
        }
        if (filters.mobileNumber) {
            conditions.push("json_extract(mandatory, '$.mobileNumber') LIKE @mobileNumber")
            params.mobileNumber = `%${filters.mobileNumber}%`
        }
        if (filters.admissionNumber) {
            conditions.push("json_extract(nonMandatory, '$.admissionNumber') LIKE @admissionNumber")
            params.admissionNumber = `%${filters.admissionNumber}%`
        }
        if (filters.admissionDate) {
            conditions.push("json_extract(nonMandatory, '$.admissionDate') = @admissionDate")
            params.admissionDate = filters.admissionDate
        }
        if (filters.rollNumber) {
            conditions.push("json_extract(nonMandatory, '$.rollNumber') LIKE @rollNumber")
            params.rollNumber = `%${filters.rollNumber}%`
        }

        const rows = db
            .prepare(`SELECT * FROM students WHERE ${conditions.join(' AND ')} ORDER BY studentName ASC`)
            .all(params) as StudentRow[]

        return rows.map(mapRow)
    },

    delete(id: string): boolean {
        const result = db.prepare('DELETE FROM students WHERE _id = ?').run(id)
        return result.changes > 0
    },

    deleteAll(schoolId: string): number {
        const result = db.prepare('DELETE FROM students WHERE schoolId = ?').run(schoolId)
        return result.changes
    },

    //  for buld import student data


    findClassesBySchool(schoolId: string): { _id: string; name: string }[] {
        return db.prepare(`SELECT _id, name FROM classes WHERE schoolId = ?`).all(schoolId) as any[]
    },

    findSectionsBySchool(schoolId: string): { _id: string; name: string; classId: string }[] {
        return db.prepare(
            `SELECT s._id, s.name, s.classId FROM sections s
         JOIN classes c ON c._id = s.classId
         WHERE c.schoolId = ?`
        ).all(schoolId) as any[]
    },

    classExists(schoolId: string, classId: string): boolean {
        const row = db.prepare(`SELECT 1 FROM classes WHERE _id = ? AND schoolId = ?`).get(classId, schoolId)
        return !!row
    },

    sectionExists(classId: string, sectionId: string): boolean {
        const row = db.prepare(`SELECT 1 FROM sections WHERE _id = ? AND classId = ?`).get(sectionId, classId)
        return !!row
    },

    srIdExists(schoolId: string, srId: string): boolean {
        const row = db.prepare(`SELECT 1 FROM students WHERE schoolId = ? AND srId = ?`).get(schoolId, srId)
        return !!row
    },

    insertStudentsBatch(inputs: StudentCreateInput[]): number {
        const insertOne = (input: StudentCreateInput) => this.create(input)

        const insertMany = db.transaction((rows: StudentCreateInput[]) => {
            let count = 0
            for (const row of rows) {
                insertOne(row)
                count++
            }
            return count
        })

        return insertMany(inputs)
    }
}