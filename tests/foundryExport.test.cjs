const assert = require('node:assert/strict')
const { createServer } = require('vite')

const characterData = {
  character: {
    id: 'foundry-export-test',
    name: 'Grimbold',
    alignment: 'lawful',
    hasLanguages: true,
    languages: ['Dwarvish'],
    appearance: 'weathered',
    personality: 'stoic'
  },
  characterStatistics: {
    hitPoints: 5,
    armourClass: 15,
    hasSpells: false,
    spell: null
  },
  characterClass: {
    name: 'Fighter',
    hd: 8,
    savingThrows: [12, 13, 14, 15, 16],
    nextLevel: 2000,
    abilities: ['Stronghold'],
    languages: '',
    arcane: false,
    divine: false
  },
  characterEquipment: {
    armour: ['Chainmail', 'Shield'],
    weapons: ['Sword', 'Spear', 'Spear'],
    adventuringGear: ['Backpack'],
    gold: 42
  },
  characterModifiers: {
    primeReq: '5%',
    strengthModDoors: '3-in-6',
    charismaModLoyalty: '7'
  },
  abilityScores: {
    strength: 16,
    intelligence: 9,
    wisdom: 11,
    dexterity: 13,
    constitution: 14,
    charisma: 10
  }
}

async function run() {
  const vite = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { middlewareMode: true }
  })

  try {
    const { toFoundryActor } = await vite.ssrLoadModule(
      '/src/utilities/foundryExport.js'
    )
    const actor = toFoundryActor(characterData)

    assert.equal(actor.name, 'Grimbold')
    assert.equal(actor.type, 'character')
    assert.equal(actor.system.details.level, 1)
    assert.equal(actor.system.details.xp.bonus, 5)
    assert.deepEqual(actor.system.languages.value, [
      'Lawful',
      'Common',
      'Dwarvish'
    ])
    assert.equal(actor.system.ac.value, 4)
    assert.equal(actor.system.aac.value, 15)
    assert.equal(actor.system.exploration.od, 3)

    for (const key of ['ft', 'ld', 'od', 'sd', 'fg', 'hn']) {
      assert.ok(actor.system.exploration[key] >= 1)
    }

    for (let level = 0; level <= 6; level++) {
      assert.deepEqual(actor.system.spells[level], { max: 0 })
    }

    const sword = actor.items.find(item => item.name === 'Sword')
    const spear = actor.items.find(item => item.name === 'Spear')
    const chainmail = actor.items.find(item => item.name === 'Chainmail')
    const shield = actor.items.find(item => item.name === 'Shield')
    const gold = actor.items.find(item => item.name === 'GP')

    assert.deepEqual(sword.system.quantity, { value: 1, max: 0 })
    assert.deepEqual(spear.system.quantity, { value: 2, max: 0 })
    assert.deepEqual(spear.system.range, {
      short: 20,
      medium: 40,
      long: 60
    })
    assert.equal(chainmail.system.equipped, true)
    assert.equal(chainmail.system.aac.value, 14)
    assert.equal(shield.system.type, 'shield')
    assert.equal(gold.system.treasure, true)
    assert.deepEqual(gold.system.quantity, { value: 42, max: 0 })
  } finally {
    await vite.close()
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
