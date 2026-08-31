// src/main/utils/studentImportMap.ts

export const STUDENT_HEADER_MAP: Record<string, string> = {
    srId: 'srId',
    newOld: 'newOld',
    studentName: 'studentName',
    currentClassId: 'currentClassId',
    currentClassName: 'currentClassName',
    currentSectionId: 'currentSectionId',
    currentSectionName: 'currentSectionName',
    isActive: 'isActive',
    profileStatus: 'profileStatus',
    studentImage: 'studentImage',
    gender: 'mandatory.gender',
    dob: 'mandatory.dob',
    educationNumber: 'mandatory.educationNumber',
    motherName: 'mandatory.motherName',
    fatherName: 'mandatory.fatherName',
    guardianName: 'mandatory.guardianName',
    aadhaarNumber: 'mandatory.aadhaarNumber',
    aadhaarName: 'mandatory.aadhaarName',
    address: 'mandatory.address',
    pincode: 'mandatory.pincode',
    mobileNumber: 'mandatory.mobileNumber',
    alternateMobile: 'mandatory.alternateMobile',
    email: 'mandatory.email',
    motherTongue: 'mandatory.motherTongue',
    socialCategory: 'mandatory.socialCategory',
    minorityGroup: 'mandatory.minorityGroup',
    bpl: 'mandatory.bpl',
    aay: 'mandatory.aay',
    ews: 'mandatory.ews',
    cwsn: 'mandatory.cwsn',
    impairments: 'mandatory.impairments',
    indian: 'mandatory.indian',
    outOfSchool: 'mandatory.outOfSchool',
    mainstreamedDate: 'mandatory.mainstreamedDate',
    disabilityCert: 'mandatory.disabilityCert',
    disabilityPercent: 'mandatory.disabilityPercent',
    bloodGroup: 'mandatory.bloodGroup',

    facilitiesProvided: 'nonMandatory.facilitiesProvided',
    facilitiesForCWSN: 'nonMandatory.facilitiesForCWSN',
    screenedForSLD: 'nonMandatory.screenedForSLD',
    sldType: 'nonMandatory.sldType',
    screenedForASD: 'nonMandatory.screenedForASD',
    screenedForADHD: 'nonMandatory.screenedForADHD',
    isGiftedOrTalented: 'nonMandatory.isGiftedOrTalented',
    participatedInCompetitions: 'nonMandatory.participatedInCompetitions',
    participatedInActivities: 'nonMandatory.participatedInActivities',
    canHandleDigitalDevices: 'nonMandatory.canHandleDigitalDevices',
    heightInCm: 'nonMandatory.heightInCm',
    weightInKg: 'nonMandatory.weightInKg',
    distanceToSchool: 'nonMandatory.distanceToSchool',
    parentEducationLevel: 'nonMandatory.parentEducationLevel',
    admissionNumber: 'nonMandatory.admissionNumber',
    admissionDate: 'nonMandatory.admissionDate',
    rollNumber: 'nonMandatory.rollNumber',
    mediumOfInstruction: 'nonMandatory.mediumOfInstruction',
    languagesStudied: 'nonMandatory.languagesStudied',
    academicStream: 'nonMandatory.academicStream',
    subjectsStudied: 'nonMandatory.subjectsStudied',
    statusInPreviousYear: 'nonMandatory.statusInPreviousYear',
    gradeStudiedLastYear: 'nonMandatory.gradeStudiedLastYear',
    enrolledUnder: 'nonMandatory.enrolledUnder',
    previousResult: 'nonMandatory.previousResult',
    marksObtainedPercentage: 'nonMandatory.marksObtainedPercentage',
    daysAttendedLastYear: 'nonMandatory.daysAttendedLastYear'
}

export const MANDATORY_KEYS = new Set([
    'gender', 'dob', 'educationNumber', 'motherName', 'fatherName', 'guardianName',
    'aadhaarNumber', 'aadhaarName', 'address', 'pincode', 'mobileNumber',
    'alternateMobile', 'email', 'motherTongue', 'socialCategory', 'minorityGroup',
    'bpl', 'aay', 'ews', 'cwsn', 'impairments', 'indian', 'outOfSchool',
    'mainstreamedDate', 'disabilityCert', 'disabilityPercent', 'bloodGroup'
])

export const NON_MANDATORY_KEYS = new Set([
    'facilitiesProvided', 'facilitiesForCWSN', 'screenedForSLD', 'sldType',
    'screenedForASD', 'screenedForADHD', 'isGiftedOrTalented',
    'participatedInCompetitions', 'participatedInActivities',
    'canHandleDigitalDevices', 'heightInCm', 'weightInKg', 'distanceToSchool',
    'parentEducationLevel', 'admissionNumber', 'admissionDate', 'rollNumber',
    'mediumOfInstruction', 'languagesStudied', 'academicStream', 'subjectsStudied',
    'statusInPreviousYear', 'gradeStudiedLastYear', 'enrolledUnder',
    'previousResult', 'marksObtainedPercentage', 'daysAttendedLastYear'
])

export function isMandatoryField(key: string): boolean {
    return MANDATORY_KEYS.has(key)
}
export function isNonMandatoryField(key: string): boolean {
    return NON_MANDATORY_KEYS.has(key)
}