import { setupAppointment } from './appointment.js';
import { setupSchedule } from './schedule.js';
import { setupStory } from './story.js';

setupStory(document.querySelector('.story'));
setupSchedule(document.querySelector('.schedule'));
setupAppointment(document.querySelector('.appointment form'));
