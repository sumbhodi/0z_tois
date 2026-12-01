

window.OZ_CARD_MANIFEST = {
 "cards": {
  "aiol": {
   "cards": [
    "aioli"
   ],
   "files": [
    "shell/aiol.js",
    "cards/aiol/aiol-tools.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "port"
  },
  "bear": {
   "cards": [
    "bear"
   ],
   "files": [
    "cards/bear/bear.js",
    "cards/bear/bear-tools.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "cubby"
  },
  "brief": {
   "cards": [
    "brief"
   ],
   "files": [
    "cards/brief/brief.css",
    "cards/brief/aimlist.js",
    "cards/brief/vitaline.js",
    "cards/brief/mover.js",
    "cards/brief/brief.js"
   ],
   "needs": {
    "cards": [
     "calendar"
    ]
   },
   "lane": "carrot"
  },
  "builder": {
   "cards": [
    "builder"
   ],
   "files": [
    "cards/builder/builder.js"
   ],
   "needs": {
    "cards": [
     "monaco"
    ]
   },
   "lane": "port"
  },
  "calendar": {
   "cards": [
    "calendar"
   ],
   "files": [
    "cards/calendar/calendar.css",
    "skin/looks.css",
    "shell/store-watch.js",
    "shell/oz-app-cal.js",
    "cards/calendar/calendar-data.js",
    "cards/calendar/calendar-logic.js",
    "cards/calendar/calendar.js",
    "cards/calendar/calendar-tools.js",
    "cards/calendar/cal-travel.js",
    "cards/calendar/cal-sync.js",
    "shell/card-looks.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "carrot"
  },
  "canvas": {
   "cards": [
    "canvas"
   ],
   "files": [
    "cards/canvas/canvas.js"
   ],
   "needs": {
    "cards": [
     "mywork"
    ]
   },
   "lane": "cubby"
  },
  "chromebox": {
   "cards": [
    "chromebox"
   ],
   "files": [
    "cards/chromebox/chromebox.css",
    "cards/chromebox/chromebox.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "monaco-tweaks"
  },
  "clioz": {
   "cards": [
    "cli"
   ],
   "files": [
    "cards/clioz/cli-card.css",
    "cards/clioz/cli-card.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "port"
  },
  "clipboard": {
   "cards": [
    "clipboard"
   ],
   "files": [
    "cards/clipboard/clipboard.css",
    "cards/clipboard/demo-prep.js",
    "cards/clipboard/clipboard.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "port"
  },
  "dashboards": {
   "cards": [
    "spa",
    "exercise",
    "food",
    "sleep"
   ],
   "files": [
    "cards/dashboards/dashboards.css",
    "cards/dashboards/wellness-import.css",
    "cards/dashboards/dashboards-data.js",
    "cards/dashboards/dashboards.js",
    "cards/dashboards/wellness-import.js",
    "cards/dashboards/clip-health-report.js",
    "cards/dashboards/food-tools.js",
    "cards/dashboards/wellness-tools.js",
    "shell/oz-app-food.js",
    "shell/oz-app-well.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "port"
  },
  "easel": {
   "cards": [
    "easel"
   ],
   "files": [
    "cards/easel/leo-edit.css",
    "cards/easel/easel.css",
    "cards/easel/easel.js",
    "cards/easel/leo-tips.js",
    "cards/easel/leo-edit.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "port"
  },
  "email": {
   "cards": [
    "email"
   ],
   "files": [
    "cards/email/email.css",
    "shell/oz-app-mail.js",
    "cards/email/email-data.js",
    "cards/email/email.js",
    "cards/email/email-tools.js",
    "cards/email/email-travel.js",
    "cards/email/email-intake.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "carrot"
  },
  "form": {
   "cards": [
    "form"
   ],
   "files": [
    "cards/form/form.css",
    "cards/form/form.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "ttt"
  },
  "games": {
   "cards": [
    "games"
   ],
   "files": [
    "cards/games/games.js",
    "cards/games/cabinet.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "port"
  },
  "learn": {
   "cards": [
    "learn"
   ],
   "files": [
    "cards/learn/learn.css",
    "cards/learn/learn.js",
    "cards/learn/learn-tools.js",
    "shell/oz-app-learn.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "port"
  },
  "library": {
   "cards": [
    "library"
   ],
   "files": [
    "cards/library/ziggurat.js",
    "cards/library/library-tools.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "port"
  },
  "monaco": {
   "cards": [
    "monaco"
   ],
   "files": [
    "cards/monaco/monaco.css",
    "cards/monaco/monaco-templates.js"
   ],
   "needs": {
    "cards": [
     "easel",
     "plan",
     "chromebox"
    ]
   },
   "lane": "monaco-tweaks"
  },
  "mywork": {
   "cards": [
    "mywork"
   ],
   "files": [
    "cards/mywork/mywork.css",
    "cards/mywork/mywork.js"
   ],
   "needs": {
    "cards": [
     "bear"
    ]
   },
   "lane": "cubby"
  },
  "plan": {
   "cards": [
    "plan"
   ],
   "files": [
    "cards/plan/plan.css",
    "cards/plan/plan.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "port"
  },
  "tiptap": {
   "cards": [
    "tiptap"
   ],
   "files": [
    "cards/tiptap/tiptap.css",
    "cards/tiptap/tiptap.js",
    "cards/tiptap/tiptap-tools.js",
    "cards/tiptap/tiptap-pit.js",
    "shell/oz-app-doc.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "port"
  },
  "vault": {
   "cards": [
    "vault"
   ],
   "files": [
    "cards/vault/vault.css",
    "cards/vault/vault.js",
    "cards/vault/vault-tools.js"
   ],
   "needs": {
    "cards": []
   },
   "lane": "port"
  }
 },
 "agents": {
  "toto": [
   "agents/toto/toto-panel.js"
  ],
  "squiggy": [
   "agents/squiggy/squiggy-panel.js"
  ],
  "nurse": [
   "agents/nurse/agent-nurse.css"
  ],
  "wellness": [
   "agents/wellness/agent-wellness.css"
  ],
  "tutor": [
   "agents/tutor/tutor.css"
  ],
  "learnbot": [
   "agents/learnbot/learnbot.css"
  ],
  "timetravel": [
   "agents/timetravel/agent-timetravel.css",
   "shell/oz-ttmaps.css",
   "shell/oz-timetravel.js",
   "shell/oz-ttscenes.js",
   "shell/oz-ttmaps.js"
  ],
  "newsie": [
   "shell/oz-newsie.js"
  ],
  "intern": [
   "shell/seat.js",
   "cards/web/web.css",
   "cards/web/web.js"
  ],
  "pa": [
   "agents/pa/pa-panel.js"
  ]
 }
}
