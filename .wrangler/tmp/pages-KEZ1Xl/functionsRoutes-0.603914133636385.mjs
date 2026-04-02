import { onRequestGet as __functions_cron_reminder_js_onRequestGet } from "/Users/magikidai/magikid-franchise/functions/functions/cron-reminder.js"
import { onRequestPost as __functions_fdd_receipt_submit_js_onRequestPost } from "/Users/magikidai/magikid-franchise/functions/functions/fdd-receipt-submit.js"
import { onRequestPost as __functions_inquiry_js_onRequestPost } from "/Users/magikidai/magikid-franchise/functions/functions/inquiry.js"
import { onRequestGet as __functions_meeting_scheduled_js_onRequestGet } from "/Users/magikidai/magikid-franchise/functions/functions/meeting-scheduled.js"
import { onRequestPost as __functions_rfc_submit_js_onRequestPost } from "/Users/magikidai/magikid-franchise/functions/functions/rfc-submit.js"
import { onRequestPost as __functions_send_fdd_js_onRequestPost } from "/Users/magikidai/magikid-franchise/functions/functions/send-fdd.js"
import { onRequestPost as __functions_send_qa_meeting_js_onRequestPost } from "/Users/magikidai/magikid-franchise/functions/functions/send-qa-meeting.js"
import { onRequestPost as __functions_send_reminder_js_onRequestPost } from "/Users/magikidai/magikid-franchise/functions/functions/send-reminder.js"
import { onRequestPost as __functions_send_signing_request_js_onRequestPost } from "/Users/magikidai/magikid-franchise/functions/functions/send-signing-request.js"
import { onRequestPost as __functions_signing_info_submit_js_onRequestPost } from "/Users/magikidai/magikid-franchise/functions/functions/signing-info-submit.js"

export const routes = [
    {
      routePath: "/functions/cron-reminder",
      mountPath: "/functions",
      method: "GET",
      middlewares: [],
      modules: [__functions_cron_reminder_js_onRequestGet],
    },
  {
      routePath: "/functions/fdd-receipt-submit",
      mountPath: "/functions",
      method: "POST",
      middlewares: [],
      modules: [__functions_fdd_receipt_submit_js_onRequestPost],
    },
  {
      routePath: "/functions/inquiry",
      mountPath: "/functions",
      method: "POST",
      middlewares: [],
      modules: [__functions_inquiry_js_onRequestPost],
    },
  {
      routePath: "/functions/meeting-scheduled",
      mountPath: "/functions",
      method: "GET",
      middlewares: [],
      modules: [__functions_meeting_scheduled_js_onRequestGet],
    },
  {
      routePath: "/functions/rfc-submit",
      mountPath: "/functions",
      method: "POST",
      middlewares: [],
      modules: [__functions_rfc_submit_js_onRequestPost],
    },
  {
      routePath: "/functions/send-fdd",
      mountPath: "/functions",
      method: "POST",
      middlewares: [],
      modules: [__functions_send_fdd_js_onRequestPost],
    },
  {
      routePath: "/functions/send-qa-meeting",
      mountPath: "/functions",
      method: "POST",
      middlewares: [],
      modules: [__functions_send_qa_meeting_js_onRequestPost],
    },
  {
      routePath: "/functions/send-reminder",
      mountPath: "/functions",
      method: "POST",
      middlewares: [],
      modules: [__functions_send_reminder_js_onRequestPost],
    },
  {
      routePath: "/functions/send-signing-request",
      mountPath: "/functions",
      method: "POST",
      middlewares: [],
      modules: [__functions_send_signing_request_js_onRequestPost],
    },
  {
      routePath: "/functions/signing-info-submit",
      mountPath: "/functions",
      method: "POST",
      middlewares: [],
      modules: [__functions_signing_info_submit_js_onRequestPost],
    },
  ]