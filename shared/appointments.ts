export const consultationTypes = ["Website Development", "Web Application", "Mobile App", "AI Solution", "UI/UX Design", "Custom Project"] as const;

export const appointmentStatuses = ["pending", "confirmed", "completed", "cancelled"] as const;

export type AppointmentStatus = (typeof appointmentStatuses)[number];

export type Appointment = { id: string; name: string; email: string; phone: string; company: string; projectType: string; projectDescription: string; appointmentDate: string; appointmentTime: string; duration: number; status: AppointmentStatus; createdAt: string; updatedAt: string };

export const consultationSlots = ["10:00 AM", "11:30 AM", "1:00 PM", "2:30 PM", "4:00 PM", "5:30 PM"];
