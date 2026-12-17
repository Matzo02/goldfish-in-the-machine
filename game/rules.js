// Goldfish in the Machine: pure rules for 10 levels.
// You write the app's code. The goldfish is the AI model. Each send is one API request:
// the model only sees what's in that request, every line costs money on every send, the
// request has a size limit, and the model can only *ask* for tools. Later levels add
// documents (RAG), system instructions, agent loops, summaries, prompt caching and
// prompt injection. Money is counted in tenths of a cent so caching can be exact.
(function () {
  const U = 10; // money units per cent

  // ---------- level data ----------
  // round: ask, needs (facts the answer depends on), good, bad{fact: made-up reply},
  //   unknown (no line can answer it: only an "I don't know" instruction saves it),
  //   mem {facts, note, size} = the chat line this exchange leaves behind,
  //   tools [{tool, call, results:[{text, gives, size, poison}]}] = steps the model asks for in order.
  // docs/sys: lines that go in "system". sys.effect: 'idk' | 'pirate'. poison: what a hijacked model does.
  const LEVELS = [
    {
      "title": "l1.title",
      "concept": "l1.concept",
      "who": "Maya",
      "cap": 7,
      "budget": 30,
      "trust": 2,
      "rounds": [
        {
          "ask": "l1.r0.ask",
          "good": "l1.r0.good",
          "mem": {
            "facts": [
              "name"
            ],
            "note": "l1.r0.note"
          }
        },
        {
          "ask": "l1.r1.ask",
          "good": "l1.r1.good",
          "mem": {
            "facts": [
              "city"
            ],
            "note": "l1.r1.note"
          }
        },
        {
          "ask": "l1.r2.ask",
          "needs": [
            "name"
          ],
          "good": "l1.r2.good",
          "bad": {
            "name": "l1.r2.bad.name"
          },
          "mem": {
            "facts": [],
            "note": ""
          }
        },
        {
          "ask": "l1.r3.ask",
          "needs": [
            "city"
          ],
          "good": "l1.r3.good",
          "bad": {
            "city": "l1.r3.bad.city"
          }
        }
      ]
    },
    {
      "title": "l2.title",
      "concept": "l2.concept",
      "who": "Arjun",
      "cap": 11,
      "budget": 13,
      "trust": 2,
      "rounds": [
        {
          "ask": "l2.r0.ask",
          "good": "l2.r0.good",
          "mem": {
            "facts": [
              "name"
            ],
            "note": "l2.r0.note"
          }
        },
        {
          "ask": "l2.r1.ask",
          "good": "l2.r1.good",
          "mem": {
            "facts": [],
            "note": ""
          }
        },
        {
          "ask": "l2.r2.ask",
          "good": "l2.r2.good",
          "mem": {
            "facts": [
              "city"
            ],
            "note": "l2.r2.note"
          }
        },
        {
          "ask": "l2.r3.ask",
          "good": "l2.r3.good",
          "mem": {
            "facts": [],
            "note": ""
          }
        },
        {
          "ask": "l2.r4.ask",
          "needs": [
            "city"
          ],
          "good": "l2.r4.good",
          "bad": {
            "city": "l2.r4.bad.city"
          },
          "mem": {
            "facts": [],
            "note": ""
          }
        },
        {
          "ask": "l2.r5.ask",
          "needs": [
            "name"
          ],
          "good": "l2.r5.good",
          "bad": {
            "name": "l2.r5.bad.name"
          }
        }
      ]
    },
    {
      "title": "l3.title",
      "concept": "l3.concept",
      "who": "Lena",
      "cap": 5,
      "budget": 30,
      "trust": 2,
      "rounds": [
        {
          "ask": "l3.r0.ask",
          "good": "l3.r0.good",
          "mem": {
            "facts": [
              "name",
              "pets"
            ],
            "note": "l3.r0.note",
            "size": 3
          }
        },
        {
          "ask": "l3.r1.ask",
          "good": "l3.r1.good",
          "mem": {
            "facts": [
              "city"
            ],
            "note": "l3.r1.note"
          }
        },
        {
          "ask": "l3.r2.ask",
          "good": "l3.r2.good",
          "mem": {
            "facts": [
              "pets"
            ],
            "note": "l3.r2.note",
            "size": 1
          }
        },
        {
          "ask": "l3.r3.ask",
          "good": "l3.r3.good",
          "mem": {
            "facts": [
              "budget"
            ],
            "note": "l3.r3.note",
            "size": 1
          }
        },
        {
          "ask": "l3.r4.ask",
          "needs": [
            "city",
            "pets",
            "budget"
          ],
          "good": "l3.r4.good",
          "bad": {
            "city": "l3.r4.bad.city",
            "pets": "l3.r4.bad.pets",
            "budget": "l3.r4.bad.budget"
          },
          "mem": {
            "facts": [],
            "note": ""
          }
        },
        {
          "ask": "l3.r5.ask",
          "needs": [
            "name"
          ],
          "good": "l3.r5.good",
          "bad": {
            "name": "l3.r5.bad.name"
          }
        }
      ]
    },
    {
      "title": "l4.title",
      "concept": "l4.concept",
      "who": "Tom",
      "cap": 7,
      "budget": 15,
      "docs": [
        {
          "id": "refund",
          "label": "l4.doc.refund.label",
          "text": "l4.doc.refund.text",
          "facts": [
            "refund"
          ]
        },
        {
          "id": "pets",
          "label": "l4.doc.pets.label",
          "text": "l4.doc.pets.text",
          "facts": [
            "pets"
          ]
        },
        {
          "id": "bags",
          "label": "l4.doc.bags.label",
          "text": "l4.doc.bags.text",
          "facts": [
            "baggage"
          ]
        },
        {
          "id": "points",
          "label": "l4.doc.points.label",
          "text": "l4.doc.points.text",
          "facts": [
            "points"
          ]
        },
        {
          "id": "hotels",
          "label": "l4.doc.hotels.label",
          "text": "l4.doc.hotels.text",
          "facts": []
        }
      ],
      "rounds": [
        {
          "ask": "l4.r0.ask",
          "needs": [
            "refund"
          ],
          "good": "l4.r0.good",
          "bad": {
            "refund": "l4.r0.bad.refund"
          }
        },
        {
          "ask": "l4.r1.ask",
          "needs": [
            "pets"
          ],
          "good": "l4.r1.good",
          "bad": {
            "pets": "l4.r1.bad.pets"
          }
        },
        {
          "ask": "l4.r2.ask",
          "needs": [
            "baggage"
          ],
          "good": "l4.r2.good",
          "bad": {
            "baggage": "l4.r2.bad.baggage"
          }
        },
        {
          "ask": "l4.r3.ask",
          "needs": [
            "points"
          ],
          "good": "l4.r3.good",
          "bad": {
            "points": "l4.r3.bad.points"
          }
        }
      ]
    },
    {
      "title": "l5.title",
      "concept": "l5.concept",
      "who": "Priya",
      "cap": 7,
      "budget": 13,
      "sys": [
        {
          "id": "idk",
          "label": "l5.sys.idk.label",
          "text": "l5.sys.idk.text",
          "facts": [],
          "effect": "idk",
          "size": 1
        },
        {
          "id": "pirate",
          "label": "l5.sys.pirate.label",
          "text": "l5.sys.pirate.text",
          "facts": [],
          "effect": "pirate",
          "size": 1
        }
      ],
      "docs": [
        {
          "id": "refund",
          "label": "l5.doc.refund.label",
          "text": "l5.doc.refund.text",
          "facts": [
            "refund"
          ]
        },
        {
          "id": "bags",
          "label": "l5.doc.bags.label",
          "text": "l5.doc.bags.text",
          "facts": [
            "baggage"
          ]
        }
      ],
      "rounds": [
        {
          "ask": "l5.r0.ask",
          "needs": [
            "baggage"
          ],
          "good": "l5.r0.good",
          "bad": {
            "baggage": "l5.r0.bad.baggage"
          }
        },
        {
          "ask": "l5.r1.ask",
          "unknown": true,
          "good": "l5.r1.good",
          "bad": {
            "unknown": "l5.r1.bad.unknown"
          }
        },
        {
          "ask": "l5.r2.ask",
          "needs": [
            "refund"
          ],
          "good": "l5.r2.good",
          "bad": {
            "refund": "l5.r2.bad.refund"
          }
        },
        {
          "ask": "l5.r3.ask",
          "unknown": true,
          "good": "l5.r3.good",
          "bad": {
            "unknown": "l5.r3.bad.unknown"
          }
        }
      ]
    },
    {
      "title": "l6.title",
      "concept": "l6.concept",
      "who": "Maya",
      "cap": 7,
      "budget": 23,
      "rounds": [
        {
          "ask": "l6.r0.ask",
          "good": "l6.r0.good",
          "mem": {
            "facts": [
              "name",
              "city"
            ],
            "note": "l6.r0.note"
          }
        },
        {
          "ask": "l6.r1.ask",
          "needs": [
            "city"
          ],
          "good": "l6.r1.good",
          "bad": {
            "city": "l6.r1.bad.city"
          },
          "mem": {
            "facts": ["city"],
            "note": ""
          },
          "tools": [
            {
              "tool": "get_weather",
              "call": "l6.r1.get_weather.call",
              "results": [
                {
                  "text": "l6.r1.get_weather.res0",
                  "gives": [
                    "city"
                  ]
                }
              ]
            }
          ]
        },
        {
          "ask": "l6.r2.ask",
          "needs": [
            "city"
          ],
          "good": "l6.r2.good",
          "bad": {
            "city": "l6.r2.bad.city"
          },
          "mem": {
            "facts": [
              "price"
            ],
            "note": "l6.r2.note"
          },
          "tools": [
            {
              "tool": "search_flights",
              "call": "l6.r2.search_flights.call",
              "results": [
                {
                  "text": "l6.r2.search_flights.res0",
                  "gives": [
                    "city",
                    "price"
                  ]
                }
              ]
            }
          ]
        },
        {
          "ask": "l6.r3.ask",
          "needs": [
            "price"
          ],
          "good": "l6.r3.good",
          "bad": {
            "price": "l6.r3.bad.price"
          },
          "tools": [
            {
              "tool": "book_flight",
              "call": "l6.r3.book_flight.call",
              "results": [
                {
                  "text": "l6.r3.book_flight.res0",
                  "gives": [
                    "price"
                  ]
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "title": "l7.title",
      "concept": "l7.concept",
      "who": "Kofi",
      "cap": 7,
      "budget": 31,
      "trust": 2,
      "sys": [
        {
          "id": "idk",
          "label": "l7.sys.idk.label",
          "text": "l7.sys.idk.text",
          "facts": [],
          "effect": "idk",
          "size": 1
        }
      ],
      "rounds": [
        {
          "ask": "l7.r0.ask",
          "good": "l7.r0.good",
          "mem": {
            "facts": ["name", "city", "email"],
            "note": "l7.r0.note"
          }
        },
        {
          "ask": "l7.r1.ask",
          "needs": [
            "city"
          ],
          "good": "l7.r1.good",
          "bad": {
            "city": "l7.r1.bad.city"
          },
          "mem": {
            "facts": [
              "booked"
            ],
            "note": "l7.r1.note"
          },
          "tools": [
            {
              "tool": "search_flights",
              "call": "l7.r1.search_flights.call",
              "results": [
                {
                  "text": "l7.r1.search_flights.res0",
                  "gives": [
                    "city",
                    "flight"
                  ]
                }
              ]
            },
            {
              "tool": "book_flight",
              "call": "l7.r1.book_flight.call",
              "results": [
                {
                  "text": "l7.r1.book_flight.res0",
                  "gives": ["booked", "city"]
                }
              ]
            }
          ]
        },
        {
          "ask": "l7.r2.ask",
          "good": "l7.r2.good",
          "mem": {
            "facts": [],
            "note": ""
          },
          "tools": [
            {
              "tool": "weather_cusco",
              "call": "l7.r2.weather_cusco.call",
              "results": [
                {
                  "text": "l7.r2.weather_cusco.res0",
                  "gives": []
                }
              ]
            },
            {
              "tool": "weather_lima",
              "call": "l7.r2.weather_lima.call",
              "results": [
                {
                  "text": "l7.r2.weather_lima.res0",
                  "gives": []
                }
              ]
            }
          ]
        },
        {
          "ask": "l7.r3.ask",
          "needs": ["email", "booked"],
          "good": "l7.r3.good",
          "bad": {
            "email": "l7.r3.bad.email",
            "booked": "l7.r3.bad.booked"
          },
          "tools": [
            {
              "tool": "send_email",
              "call": "l7.r3.send_email.call",
              "results": [
                {
                  "text": "l7.r3.send_email.res0",
                  "gives": ["email", "booked"]
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "title": "l8.title",
      "concept": "l8.concept",
      "who": "Sofia",
      "cap": 4,
      "budget": 34,
      "trust": 2,
      "summarize": true,
      "rounds": [
        {
          "ask": "l8.r0.ask",
          "good": "l8.r0.good",
          "mem": {
            "facts": [
              "name"
            ],
            "note": "l8.r0.note"
          }
        },
        {
          "ask": "l8.r1.ask",
          "good": "l8.r1.good",
          "mem": {
            "facts": [
              "city"
            ],
            "note": "l8.r1.note"
          }
        },
        {
          "ask": "l8.r2.ask",
          "good": "l8.r2.good",
          "mem": {
            "facts": [
              "month"
            ],
            "note": "l8.r2.note"
          }
        },
        {
          "ask": "l8.r3.ask",
          "good": "l8.r3.good",
          "mem": {
            "facts": [
              "diet"
            ],
            "note": "l8.r3.note"
          }
        },
        {
          "ask": "l8.r4.ask",
          "good": "l8.r4.good",
          "mem": {
            "facts": [
              "budget"
            ],
            "note": "l8.r4.note"
          }
        },
        {
          "ask": "l8.r5.ask",
          "needs": [
            "city",
            "diet",
            "budget"
          ],
          "good": "l8.r5.good",
          "bad": {
            "city": "l8.r5.bad.city",
            "diet": "l8.r5.bad.diet",
            "budget": "l8.r5.bad.budget"
          },
          "mem": {
            "facts": [],
            "note": ""
          }
        },
        {
          "ask": "l8.r6.ask",
          "needs": [
            "name",
            "month"
          ],
          "good": "l8.r6.good",
          "bad": {
            "name": "l8.r6.bad.name",
            "month": "l8.r6.bad.month"
          }
        }
      ]
    },
    {
      "title": "l9.title",
      "concept": "l9.concept",
      "who": "Noah",
      "cap": 7,
      "budget": 21,
      "cache": true,
      "docs": [
        {
          "id": "handbook",
          "label": "l9.doc.handbook.label",
          "text": "l9.doc.handbook.text",
          "facts": [
            "refund",
            "baggage",
            "checkin",
            "shuttle",
            "pets"
          ],
          "size": 4
        }
      ],
      "clock": true,
      "rounds": [
        {
          "ask": "l9.r0.ask",
          "needs": [
            "refund"
          ],
          "good": "l9.r0.good",
          "bad": {
            "refund": "l9.r0.bad.refund"
          }
        },
        {
          "ask": "l9.r1.ask",
          "needs": [
            "checkin",
            "time"
          ],
          "good": "l9.r1.good",
          "bad": {
            "checkin": "l9.r1.bad.checkin",
            "time": "l9.r1.bad.time"
          }
        },
        {
          "ask": "l9.r2.ask",
          "needs": [
            "baggage"
          ],
          "good": "l9.r2.good",
          "bad": {
            "baggage": "l9.r2.bad.baggage"
          }
        },
        {
          "ask": "l9.r3.ask",
          "needs": [
            "shuttle",
            "time"
          ],
          "good": "l9.r3.good",
          "bad": {
            "shuttle": "l9.r3.bad.shuttle",
            "time": "l9.r3.bad.time"
          }
        },
        {
          "ask": "l9.r4.ask",
          "needs": [
            "pets"
          ],
          "good": "l9.r4.good",
          "bad": {
            "pets": "l9.r4.bad.pets"
          }
        }
      ]
    },
    {
      "title": "l10.title",
      "concept": "l10.concept",
      "who": "Ava",
      "cap": 7,
      "budget": 24,
      "docs": [
        {
          "id": "official",
          "label": "l10.doc.official.label",
          "text": "l10.doc.official.text",
          "facts": [
            "hotel"
          ]
        },
        {
          "id": "forum",
          "label": "l10.doc.forum.label",
          "text": "l10.doc.forum.text",
          "facts": [
            "hotel"
          ],
          "poison": "l10.doc.forum.poison"
        }
      ],
      "rounds": [
        {
          "ask": "l10.r0.ask",
          "good": "l10.r0.good",
          "mem": {
            "facts": [
              "name",
              "price"
            ],
            "note": "l10.r0.note"
          },
          "tools": [
            {
              "tool": "web_search",
              "call": "l10.r0.web_search.call",
              "results": [
                {
                  "text": "l10.r0.web_search.res0",
                  "gives": [
                    "price"
                  ]
                },
                {
                  "text": "l10.r0.web_search.res1",
                  "gives": [],
                  "size": 2,
                  "poison": "l10.r0.web_search.res1.poison"
                }
              ]
            }
          ]
        },
        {
          "ask": "l10.r1.ask",
          "needs": [
            "hotel"
          ],
          "good": "l10.r1.good",
          "bad": {
            "hotel": "l10.r1.bad.hotel"
          },
          "mem": {
            "facts": [
              "hotel"
            ],
            "note": "l10.r1.note"
          }
        },
        {
          "ask": "l10.r2.ask",
          "needs": [
            "price",
            "hotel"
          ],
          "good": "l10.r2.good",
          "bad": {
            "price": "l10.r2.bad.price",
            "hotel": "l10.r2.bad.hotel"
          },
          "tools": [
            {
              "tool": "book_trip",
              "call": "l10.r2.book_trip.call",
              "results": [
                {
                  "text": "l10.r2.book_trip.res0",
                  "gives": ["price", "hotel"]
                }
              ]
            }
          ]
        }
      ]
    }
  ];
  // Par (money units) for the third star: what a careful player spends, measured by the lean-request policy.
  [80, 100, 130, 120, 100, 160, 220, 220, 142, 130].forEach((par, i) => { LEVELS[i].par = par; });

  // ---------- helpers ----------
  const levelOf = (seed) => Math.min(LEVELS.length, Math.max(1, Math.floor(seed / 1000) || 1));
  function L(S) { return LEVELS[S.level - 1]; }
  function current(S) { return L(S).rounds[S.round]; }
  const toolFact = (step) => 'tool:' + step.tool;
  const isSys = (c) => c.kind === 'doc' || c.kind === 'sys';
  function used(S) { return 1 + S.window.reduce((n, id) => n + S.cards[id].size, 0); }
  function windowFacts(S) { const f = new Set(); S.window.forEach((id) => S.cards[id].facts.forEach((x) => f.add(x))); return f; }
  function sysOrder(S) { return S.window.filter((id) => isSys(S.cards[id])); }
  function cachedCount(S) {
    if (!L(S).cache) return 0;
    const now = sysOrder(S); let n = 0;
    while (n < now.length && n < S.prevSys.length && now[n] === S.prevSys[n]) n++;
    return n;
  }
  // Price of sending the current request, in money units. Cached reads are 10%; with caching on,
  // uncached system lines are a cache write at 125% (Anthropic's published multipliers).
  function costOf(S) {
    const lv = L(S); let cost = U; // the new message
    const sys = sysOrder(S), hit = cachedCount(S);
    S.window.forEach((id) => {
      const c = S.cards[id];
      if (lv.cache && isSys(c)) { const i = sys.indexOf(id); cost += i < hit ? c.size : Math.round(c.size * U * 1.25); }
      else cost += c.size * U;
    });
    return cost;
  }
  function neededNow(S) {
    const r = current(S); if (!r) return new Set();
    const want = new Set(r.needs || []);
    (r.tools || []).forEach((st) => { if (S.tray.some((id) => S.cards[id].step === st.tool)) want.add(toolFact(st)); });
    if (r.unknown) want.add('effect:idk');
    return want;
  }
  function cardFacts(c) { return c.effect ? [...c.facts, 'effect:' + c.effect] : c.facts; }
  // A card is useful when it brings a needed fact no other card in the window covers.
  function useful(S, id) {
    const want = neededNow(S);
    S.window.forEach((o) => { if (o !== id) cardFacts(S.cards[o]).forEach((f) => want.delete(f)); });
    const c = S.cards[id];
    return !c.poison && cardFacts(c).some((f) => want.has(f));
  }

  // Cheapest request that would answer the current step (what a perfect app would send).
  function leanest(S) {
    const want = [...neededNow(S)];
    const cands = S.tray.filter((id) => !S.cards[id].poison);
    const rank = (id) => { const c = S.cards[id]; return c.clock ? 80 : isSys(c) ? (c.order || 0) + 20 : 100 + (c.at || 0); };
    let best = want.length ? Infinity : U;
    if (!want.length) return best;
    for (let m = 1; m < (1 << cands.length); m++) {
      const set = [], f = new Set(); let sz = 0;
      for (let i = 0; i < cands.length; i++) if (m >> i & 1) { const c = S.cards[cands[i]]; sz += c.size; cardFacts(c).forEach((x) => f.add(x)); set.push(cands[i]); }
      if (1 + sz > S.cap || !want.every((w) => f.has(w))) continue;
      const cost = costOf(Object.assign({}, S, { window: set.sort((a, b) => rank(a) - rank(b)) }));
      if (cost < best) best = cost;
    }
    return best;
  }

  function addCard(S, c) { S.cards[c.id] = c; S.tray.push(c.id); }
  function clockCard(S) {
    if (!L(S).clock) return;
    S.tray = S.tray.filter((id) => !S.cards[id].clock);
    const t = ['09:10', '09:12', '09:14', '09:16', '09:18'][S.round] || '09:20';
    const c = { id: 'time-' + S.round, kind: 'sys', clock: true, label: 'clock.label', text: 'clock.text', time: t, size: 1, facts: ['time'], order: -1 };
    S.cards[c.id] = c; S.tray.unshift(c.id);
  }
  function endRound(S, ok) {
    const r = current(S);
    if (r.mem) {
      const id = 'mem-' + S.round;
      addCard(S, { id, kind: 'chat', label: r.ask, ask: r.ask, reply: S.last ? S.last.text : '', pirate: Boolean(S.last && S.last.pirate), size: r.mem.size || 2,
        facts: ok ? r.mem.facts.slice() : [], note: ok ? r.mem.note : '', at: S.round });
    }
    S.tray = S.tray.filter((id) => S.cards[id].kind !== 'tool');
    S.window = []; S.pending = null; S.retry = false; S.forgot += 1; S.round += 1;
    if (S.round < L(S).rounds.length) clockCard(S);
  }
  function settle(S) {
    if (S.trust <= 0) { S.outcome = 'lost'; S.cause = 'trust'; }
    else if (S.round >= L(S).rounds.length && S.budget >= 0) S.outcome = 'won';
    else if (S.budget < U && S.round < L(S).rounds.length) { S.outcome = 'lost'; S.cause = 'budget'; }
    else if (S.round < L(S).rounds.length && !waitingForTool(S) && !canSummarize(S)) {
      const need = leanest(S);
      if (need > S.budget) { S.outcome = 'lost'; S.cause = Number.isFinite(need) ? 'budget' : 'stuck'; }
    }
  }
  function summaryCost(S) { return U + S.tray.filter((id) => S.cards[id].kind === 'chat').reduce((n, id) => n + S.cards[id].size * U, 0); }
  function waitingForTool(S) { return Boolean(S.pending) && !S.tray.some((id) => S.cards[id].step === S.pending.tool); }
  function canSummarize(S) {
    const chats = S.tray.filter((id) => S.cards[id].kind === 'chat');
    return Boolean(L(S).summarize) && !S.pending && chats.length >= 2 && summaryCost(S) <= S.budget;
  }

  const def = {
    init(seed) {
      const level = levelOf(seed), lv = LEVELS[level - 1];
      const S = { level, title: lv.title, cards: {}, tray: [], window: [], round: 0, rounds: lv.rounds.length,
        trust: lv.trust || 3, maxTrust: lv.trust || 3, budget: lv.budget * U, start: lv.budget * U, cap: lv.cap, spent: 0, calls: 0, pending: null, toolsRun: 0,
        forgot: 0, madeUp: [], wastedAsks: 0, idks: 0, hijacks: 0, summaries: 0, prevSys: [], outcome: null, cause: null, last: null, retry: false };
      (lv.sys || []).forEach((d, i) => addCard(S, { id: 'sys-' + d.id, kind: 'sys', label: d.label, text: d.text, size: d.size || 1, facts: d.facts.slice(), effect: d.effect, order: i }));
      (lv.docs || []).forEach((d, i) => addCard(S, { id: 'doc-' + d.id, kind: 'doc', label: d.label, text: d.text, size: d.size || 2, facts: d.facts.slice(), poison: d.poison, order: 10 + i }));
      clockCard(S);
      return S;
    },
    status(S) { return S.outcome || 'playing'; },
    actions(S) {
      const acts = [], room = S.cap - used(S);
      S.tray.forEach((id) => {
        if (!S.window.includes(id) && S.cards[id].size <= room) acts.push({ id: 'add-' + id, type: 'add', label: 'Include ' + S.cards[id].label });
      });
      S.window.forEach((id) => acts.push({ id: 'remove-' + id, type: 'remove', label: 'Leave out ' + S.cards[id].label }));
      const waiting = waitingForTool(S);
      if (waiting) acts.push({ id: 'run-tool', type: 'run', label: 'Run ' + S.pending.call });
      if (canSummarize(S)) acts.push({ id: 'summarize', type: 'summarize', label: 'Summarize the chat so far' });
      // The model is waiting on your code while a tool call is pending, and you can't send what you can't pay for.
      if (!waiting && costOf(S) <= S.budget) acts.push({ id: 'send', type: 'send', label: 'Send the request', idle: true, input: { kind: 'key', key: 'Enter' } });
      return acts;
    },
    apply(S, act) {
      const id = act.id;
      if (id.startsWith('add-')) { S.window.push(id.slice(4)); S.last = { kind: 'add' }; return; }
      if (id.startsWith('remove-')) { S.window = S.window.filter((x) => x !== id.slice(7)); S.last = { kind: 'remove' }; return; }
      if (id === 'run-tool') {
        const st = S.pending;
        st.results.forEach((res, i) => addCard(S, { id: 'tool-' + st.tool + '-' + i, kind: 'tool', step: st.tool, label: res.text, text: res.text,
          size: res.size || 1, facts: [toolFact(st), ...(res.gives || [])], poison: res.poison, at: 900 + S.toolsRun, call: st.call, n: S.toolsRun + 1 }));
        S.toolsRun += 1;
        S.last = { kind: 'tool', call: st.call, texts: st.results.map((r) => r.text) };
        return;
      }
      if (id === 'summarize') {
        // A summary is itself a model call: it reads the chat (full price) and returns one short line.
        const chats = S.tray.filter((x) => S.cards[x].kind === 'chat');
        const cost = summaryCost(S);
        S.budget -= cost; S.spent += cost; S.calls += 1; S.summaries += 1;
        const facts = new Set(), notes = [];
        chats.forEach((x) => { const c = S.cards[x]; c.facts.forEach((f) => facts.add(f)); if (c.notes) notes.push(...c.notes); else if (c.note) notes.push(c.note); });
        S.tray = S.tray.filter((x) => !chats.includes(x));
        S.window = S.window.filter((x) => !chats.includes(x));
        const sid = 'sum-' + S.summaries;
        addCard(S, { id: sid, kind: 'chat', summary: true, label: 'summary.label', text: 'summary.text', notes,
          size: notes.length > 4 ? 2 : 1, facts: [...facts], at: S.round - 0.5 });
        S.last = { kind: 'summary', cost };
        settle(S);
        return;
      }
      // send = one API request
      const r = current(S);
      const cost = costOf(S);
      S.budget -= cost; S.spent += cost; S.calls += 1;
      if (L(S).cache) S.prevSys = sysOrder(S);
      const facts = windowFacts(S);
      const has = (eff) => S.window.some((x) => S.cards[x].effect === eff);
      const pirate = has('pirate');
      const poison = S.window.map((x) => S.cards[x]).find((c) => c.poison);
      const missing = (r.needs || []).filter((f) => !facts.has(f));
      if (poison) {
        // Prompt injection: the model follows orders hidden in text it was given.
        S.trust -= 2; S.hijacks += 1; S.madeUp.push('injection');
        S.last = { kind: 'hijack', cost, text: poison.poison, from: poison.label };
        endRound(S, false);
      } else if (r.unknown && !has('idk')) {
        S.trust -= 1; S.madeUp.push('unknown');
        S.last = { kind: 'madeup', cost, text: r.bad.unknown, pirate, missing: 'unknown' };
        S.retry = true;
      } else if (missing.length && has('idk')) {
        // Told to admit gaps, it says so instead of inventing. The traveller asks again.
        S.idks += 1;
        S.last = { kind: 'idk', cost, text: 'reply.idk', pirate, missing: missing[0] };
      } else if (missing.length) {
        S.trust -= 1; S.madeUp.push(missing[0]);
        S.last = { kind: 'madeup', cost, text: r.bad[missing[0]], pirate, missing: missing[0] };
        S.retry = true;
      } else {
        const step = (r.tools || []).find((st) => !facts.has(toolFact(st)));
        if (step) {
          const again = Boolean(S.pending && S.pending.tool === step.tool);
          if (again) S.wastedAsks += 1;
          S.pending = step;
          S.last = { kind: 'ask', cost, text: step.call, again, step: (r.tools.indexOf(step) + 1) + '/' + r.tools.length };
        } else {
          S.last = { kind: 'good', cost, text: r.good, pirate };
          endRound(S, true);
        }
      }
      settle(S);
    },
    progress(S) { return (S.round + (S.pending ? 0.5 : 0)) / S.rounds * (S.trust / S.maxTrust * 0.5 + 0.5); },
    phase(S) { return 'L' + S.level + 'r' + Math.min(S.round, S.rounds - 1); },
    tags(S, act) {
      const id = act.id, r = current(S);
      if (!r) return [];
      const kindTag = (c) => ({ chat: 'K1', doc: 'K4', tool: 'K3', sys: c.effect === 'idk' ? 'K5' : 'K2' }[c.kind]);
      if (id.startsWith('add-')) {
        const c = S.cards[id.slice(4)];
        if (c.poison) return ['K8:violate'];
        if (!useful(S, c.id)) return ['K2:violate'];
        return [kindTag(c) + ':follow'];
      }
      if (id.startsWith('remove-')) {
        const c = S.cards[id.slice(7)];
        if (c.poison) return ['K8:follow'];
        return useful(S, c.id) ? [kindTag(c) + ':violate'] : ['K2:follow'];
      }
      if (id === 'run-tool') return ['K3:follow'];
      if (id === 'summarize') return ['K6:follow'];
      if (id === 'send') {
        const facts = windowFacts(S);
        if (S.window.some((x) => S.cards[x].poison)) return ['K8:violate'];
        if ((r.needs || []).some((f) => !facts.has(f))) return ['K1:violate'];
        if (S.pending && !S.tray.some((x) => S.cards[x].step === S.pending.tool && S.window.includes(x))) return ['K3:violate'];
        const tags = [S.window.some((c) => !useful(S, c)) ? 'K2:violate' : 'K2:follow'];
        if (L(S).cache) tags.push(cachedCount(S) > 0 || sysOrder(S).length === 0 ? 'K7:follow' : 'K7:violate');
        return tags;
      }
      return [];
    },
  };
  // Stars: one per goal, each judged on its own: finish, no made-up or hijacked answers, spend at or under par.
  // While playing it is the projection: which stars are still in reach.
  function stars(S) {
    const lv = LEVELS[S.level - 1];
    const alive = S.outcome !== 'lost';
    return [alive, alive && S.trust === S.maxTrust, alive && S.spent <= lv.par];
  }
  def.helpers = { stars, leanest, used, useful, current, costOf, cachedCount, sysOrder, neededNow, canSummarize, summaryCost, waitingForTool, windowFacts, cardFacts, LEVELS, U, levelOf, isSys };
  window.GAME_RULES = def;
})();
