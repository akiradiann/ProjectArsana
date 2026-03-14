import cron from 'node-cron';
import prisma from '../config/database.js';
import { notificationService } from '../services/notification.service.js';

export const initCronJobs = () => {
    // Run daily at midnight (00:00)
    cron.schedule('0 0 * * *', async () => {
        console.log('Running daily cron job for reminders...');
        try {
            await checkUpcomingEvents();
        } catch (error) {
            console.error('Error in checkUpcomingEvents:', error);
        }
        
        try {
            await checkActionItems();
        } catch (error) {
            console.error('Error in checkActionItems:', error);
        }

        try {
            await autoCompleteOverdueActions();
        } catch (error) {
            console.error('Error in autoCompleteOverdueActions:', error);
        }
    });
};

const checkUpcomingEvents = async () => {
    const reminders = [7, 3, 1];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const days of reminders) {
        const targetDate = new Date(today);
        targetDate.setDate(today.getDate() + days);
        const nextDay = new Date(targetDate);
        nextDay.setDate(targetDate.getDate() + 1);

        const upcomingInvitations = await prisma.invitation.findMany({
            where: {
                eventDate: {
                    gte: targetDate,
                    lt: nextDay,
                },
            },
        });

        for (const invitation of upcomingInvitations) {
            try {
                const type = `AGENDA_H${days}`;
                
                const existing = await prisma.notification.findFirst({
                    where: {
                        type: type,
                        entityId: invitation.letterId,
                        entityType: 'INVITATION',
                        createdAt: {
                             gte: new Date(new Date().getTime() - 24 * 60 * 60 * 1000)
                        }
                    }
                });

                if (!existing) {
                    console.log(`Sending ${type} for Invitation ${invitation.id} (Letter ${invitation.letterId})`);
                    await notificationService.notifyUpcomingEvent(invitation.letterId, invitation.eventDate, invitation.location, days);
                }
            } catch (innerError) {
                console.error(`Error processing reminder for Invitation ${invitation.id}:`, innerError);
            }
        }
    }
};

const checkActionItems = async () => {
    const reminders = [7, 3, 1];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const days of reminders) {
        const targetDate = new Date(today);
        targetDate.setDate(today.getDate() + days);
        const nextDay = new Date(targetDate);
        nextDay.setDate(targetDate.getDate() + 1);

        const upcomingActions = await prisma.actionItem.findMany({
            where: {
                dueDate: {
                    gte: targetDate,
                    lt: nextDay,
                },
                isCompleted: false,
            },
        });

        for (const action of upcomingActions) {
            try {
                const type = `ACTION_H${days}`;
                
                const existing = await prisma.notification.findFirst({
                    where: {
                        type: type,
                        entityId: action.letterId,
                        entityType: 'ACTION_ITEM',
                        createdAt: {
                             gte: new Date(new Date().getTime() - 24 * 60 * 60 * 1000)
                        }
                    }
                });

                if (!existing) {
                     console.log(`Sending ${type} for ActionItem ${action.id} (Letter ${action.letterId})`);
                     await notificationService.notifyActionDue(action.letterId, action.dueDate, days);
                }
            } catch (innerError) {
                console.error(`Error processing reminder for ActionItem ${action.id}:`, innerError);
            }
        }
    }
};

const autoCompleteOverdueActions = async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    console.log('Checking for overdue action items to auto-complete...');

    const result = await prisma.actionItem.updateMany({
        where: {
            dueDate: {
                lt: today,
            },
            isCompleted: false,
        },
        data: {
            isCompleted: true,
            completedAt: new Date(),
        },
    });

    if (result.count > 0) {
        console.log(`Auto-completed ${result.count} overdue action items.`);
    }
};
