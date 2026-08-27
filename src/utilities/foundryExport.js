import weaponsData from '../data/weaponsData'
import equipmentData from '../data/equipmentData'

const ARMOUR = {
  Leather: {
    type: 'light',
    ac: 7,
    aac: 12,
    cost: 20,
    weight: 200,
    itemslots: 1
  },
  Chainmail: {
    type: 'heavy',
    ac: 5,
    aac: 14,
    cost: 40,
    weight: 400,
    itemslots: 2
  },
  'Plate mail': {
    type: 'heavy',
    ac: 3,
    aac: 16,
    cost: 60,
    weight: 500,
    itemslots: 2
  },
  Shield: {
    type: 'shield',
    ac: 1,
    aac: 1,
    cost: 10,
    weight: 100,
    itemslots: 1
  }
}

const CLASS_TRAITS = {
  Dwarf: { movement: 60, exploration: { ld: 2, ft: 2 } },
  Duergar: { movement: 60, exploration: { ld: 2, ft: 2 } },
  Gnome: { movement: 60, exploration: { ld: 2 } },
  Svirfneblin: { movement: 60, exploration: { ld: 2 } },
  Halfling: { movement: 90, exploration: { ld: 2 } },
  Elf: { movement: 120, exploration: { ld: 2, sd: 2 } },
  Drow: { movement: 120, exploration: { ld: 2, sd: 2 } }
}

const ITEM_ICONS = {
  ability: 'icons/svg/upgrade.svg',
  armor: 'icons/svg/shield.svg',
  item: 'icons/svg/item-bag.svg',
  spell: 'icons/svg/book.svg',
  weapon: 'icons/svg/sword.svg'
}

function randomId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  const randomValues = new Uint8Array(16)

  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(randomValues)
  } else {
    for (let i = 0; i < randomValues.length; i++) {
      randomValues[i] = Math.floor(Math.random() * 256)
    }
  }

  return [...randomValues].map(value => chars[value % chars.length]).join('')
}

function makeItem(name, type, system) {
  return {
    _id: randomId(),
    name,
    type,
    img: ITEM_ICONS[type],
    system,
    effects: [],
    folder: null,
    sort: 0,
    flags: {}
  }
}

function parseQuantityName(value) {
  const text = String(value).trim()
  const match = text.match(/^(.+?)\s*\(x(\d+)\)$/i)

  return match
    ? { name: match[1].trim(), quantity: Number(match[2]) }
    : { name: text, quantity: 1 }
}

function consolidateItems(values = []) {
  const quantities = new Map()

  values.filter(Boolean).forEach(value => {
    const { name, quantity } = parseQuantityName(value)
    quantities.set(name, (quantities.get(name) || 0) + quantity)
  })

  return [...quantities].map(([name, quantity]) => ({ name, quantity }))
}

function parseMissileRange(qualities = []) {
  const missile = qualities.find(quality => /^Missile\s*\(/i.test(quality))
  if (!missile) return { short: 0, medium: 0, long: 0 }

  const ranges = [...missile.matchAll(/(\d+)\s*['’]/g)]
    .map(match => Number(match[1]))

  return {
    short: ranges[1] || ranges[0] || 0,
    medium: ranges[3] || 0,
    long: ranges[5] || ranges[ranges.length - 1] || 0
  }
}

function parseInteger(value, fallback = 0) {
  const match = String(value ?? '').match(/-?\d+/)
  return match ? Number(match[0]) : fallback
}

function buildWeaponItems(weapons) {
  return consolidateItems(weapons).map(({ name, quantity }) => {
    const weapon = weaponsData.find(item => item.name === name)
    const qualities = weapon?.qualities || []
    const missile = qualities.some(quality => /^Missile\s*\(/i.test(quality))
    const melee = qualities.includes('Melee')

    return makeItem(name, 'weapon', {
      damage: weapon?.damage || '1d6',
      description: '',
      tags: qualities
        .filter(quality => !/^Missile\s*\(/i.test(quality))
        .map(value => ({ value })),
      equipped: true,
      save: '',
      range: parseMissileRange(qualities),
      bonus: 0,
      pattern: 'transparent',
      missile,
      melee,
      slow: qualities.includes('Slow'),
      counter: { value: 0, max: 0 },
      cost: weapon?.price || 0,
      containerId: '',
      quantity: { value: quantity, max: 0 },
      weight: weapon?.weight || 0,
      itemslots: 1
    })
  })
}

function buildArmourItems(armour) {
  return consolidateItems(armour)
    .filter(({ name }) => name !== 'Unarmoured')
    .map(({ name, quantity }) => {
      const item = ARMOUR[name]

      return makeItem(name, 'armor', {
        type: item?.type || 'light',
        ac: { value: item?.ac ?? 9 },
        aac: { value: item?.aac ?? 10 },
        description: '',
        tags: [],
        equipped: true,
        cost: item?.cost || 0,
        containerId: '',
        quantity: { value: quantity, max: 0 },
        weight: item?.weight || 0,
        itemslots: item?.itemslots || 1
      })
    })
}

function buildGearItems(adventuringGear) {
  return consolidateItems(adventuringGear).map(({ name, quantity }) => {
    const gear = equipmentData.find(item => item.name === name)

    return makeItem(name, 'item', {
      treasure: false,
      description: '',
      tags: [],
      equipped: false,
      cost: gear?.price || 0,
      containerId: '',
      quantity: { value: quantity, max: 0 },
      weight: 0,
      itemslots: 0
    })
  })
}

function buildGoldItem(gold) {
  const quantity = Number(gold) || 0
  if (quantity < 1) return []

  return [makeItem('GP', 'item', {
    treasure: true,
    description: 'Starting gold',
    tags: [{ value: 'coin' }],
    equipped: false,
    cost: 1,
    containerId: '',
    quantity: { value: quantity, max: 0 },
    weight: 1,
    itemslots: 0
  })]
}

function buildAbilityItems(abilities = []) {
  return abilities.map(name => makeItem(name, 'ability', {
    save: '',
    pattern: 'transparent',
    requirements: '',
    roll: '',
    rollType: '',
    rollTarget: 0,
    blindroll: false,
    description: '',
    tags: []
  }))
}

function spellClass(characterClass) {
  if (characterClass.divine) return 'Cleric'
  if (/druid/i.test(characterClass.name)) return 'Druid'
  if (/illusionist/i.test(characterClass.name)) return 'Illusionist'
  if (/necromancer/i.test(characterClass.name)) return 'Necromancer'
  return 'Magic-User'
}

function buildSpellItems(characterStatistics, characterClass) {
  if (!characterStatistics.hasSpells || !characterStatistics.spell) return []

  return [makeItem(characterStatistics.spell, 'spell', {
    save: '',
    lvl: 1,
    class: spellClass(characterClass),
    duration: '',
    range: '',
    roll: '',
    memorized: 1,
    cast: 0,
    description: '',
    tags: []
  })]
}

function buildBiography(character, characterClass) {
  return [
    character.appearance && `<p><strong>Appearance:</strong> ${character.appearance}</p>`,
    (character.background || character.backgroundSkill) &&
      `<p><strong>Background:</strong> ${character.background || character.backgroundSkill}</p>`,
    character.personality && `<p><strong>Personality:</strong> ${character.personality}</p>`,
    character.misfortune && `<p><strong>Misfortune:</strong> ${character.misfortune}</p>`,
    characterClass.description && `<p>${characterClass.description}</p>`
  ].filter(Boolean).join('')
}

function buildLanguages(character, characterClass, alignment) {
  const values = [
    alignment,
    'Common',
    ...String(characterClass.languages || '').split(','),
    ...(character.hasLanguages ? character.languages || [] : [])
  ]
    .map(value => value.trim())
    .filter(Boolean)

  return [...new Set(values)]
}

function buildSpellSlots(enabled, hasStartingSpell) {
  const spells = { enabled }

  for (let level = 0; level <= 6; level++) {
    spells[level] = { max: level === 1 && hasStartingSpell ? 1 : 0 }
  }

  return spells
}

export function toFoundryActor({
  character,
  characterStatistics,
  characterClass,
  characterEquipment,
  characterModifiers,
  abilityScores
}) {
  const alignment = character.alignment
    ? character.alignment.charAt(0).toUpperCase() + character.alignment.slice(1)
    : ''
  const classTraits = CLASS_TRAITS[characterClass.name] || {
    movement: 120,
    exploration: {}
  }
  const hasStartingSpell = Boolean(
    characterStatistics.hasSpells && characterStatistics.spell
  )
  const spellsEnabled = Boolean(
    characterClass.arcane ||
    characterClass.arcaneSpells ||
    characterClass.divine ||
    hasStartingSpell
  )
  const aac = Number(characterStatistics.armourClass) || 10

  return {
    name: character.name || 'Unnamed Adventurer',
    type: 'character',
    img: 'icons/svg/mystery-man.svg',
    system: {
      details: {
        class: characterClass.name,
        title: '',
        alignment,
        level: 1,
        xp: {
          value: 0,
          share: 100,
          bonus: parseInteger(
            characterModifiers.primeReqMod ?? characterModifiers.primeReq
          ),
          next: Number(characterClass.nextLevel) || 0
        },
        biography: buildBiography(character, characterClass),
        notes: hasStartingSpell
          ? `Starting spell: ${characterStatistics.spell}`
          : '',
        treasure: '',
        magic: { bonus: 0 }
      },
      scores: {
        str: { value: Number(abilityScores.strength), bonus: 0 },
        int: { value: Number(abilityScores.intelligence), bonus: 0 },
        wis: { value: Number(abilityScores.wisdom), bonus: 0 },
        dex: { value: Number(abilityScores.dexterity), bonus: 0 },
        con: { value: Number(abilityScores.constitution), bonus: 0 },
        cha: { value: Number(abilityScores.charisma), bonus: 0 }
      },
      hp: {
        hd: `1d${characterClass.hd || 6}`,
        value: Number(characterStatistics.hitPoints),
        max: Number(characterStatistics.hitPoints)
      },
      ac: { value: 19 - aac, mod: 0 },
      aac: { value: aac, mod: 0 },
      thac0: {
        value: 19,
        bba: 0,
        mod: { melee: 0, missile: 0 }
      },
      saves: {
        death: { value: Number(characterClass.savingThrows[0]) },
        wand: { value: Number(characterClass.savingThrows[1]) },
        paralysis: { value: Number(characterClass.savingThrows[2]) },
        breath: { value: Number(characterClass.savingThrows[3]) },
        spell: { value: Number(characterClass.savingThrows[4]) }
      },
      exploration: {
        ft: classTraits.exploration.ft || 1,
        ld: classTraits.exploration.ld || 1,
        od: parseInteger(characterModifiers.strengthModDoors, 2),
        sd: classTraits.exploration.sd || 1,
        fg: 1,
        hn: 1
      },
      movement: { base: classTraits.movement },
      encumbrance: { max: 1600 },
      config: { movementAuto: true },
      initiative: { value: 0, mod: 0 },
      spells: buildSpellSlots(spellsEnabled, hasStartingSpell),
      languages: {
        value: buildLanguages(character, characterClass, alignment)
      },
      retainer: {
        enabled: false,
        loyalty: parseInteger(characterModifiers.charismaModLoyalty, 7),
        wage: ''
      }
    },
    items: [
      ...buildWeaponItems(characterEquipment.weapons),
      ...buildArmourItems(characterEquipment.armour),
      ...buildGearItems(characterEquipment.adventuringGear),
      ...buildGoldItem(characterEquipment.gold),
      ...buildAbilityItems(characterClass.abilities),
      ...buildSpellItems(characterStatistics, characterClass)
    ],
    effects: [],
    folder: null,
    sort: 0,
    ownership: { default: 0 },
    flags: {
      'ose-character-generator': {
        source: 'dndcharacter.com',
        characterId: character.id || null
      }
    }
  }
}
