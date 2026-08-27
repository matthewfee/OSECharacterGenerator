import React from 'react'
import download from 'downloadjs'
import PropTypes from 'prop-types'
import { toFoundryActor } from '../../utilities/foundryExport'

export default function FoundryExport(props) {
  const {
    character,
    characterStatistics,
    characterClass,
    characterEquipment,
    characterModifiers,
    abilityScores
  } = props

  function handleExport() {
    const actor = toFoundryActor({
      character,
      characterStatistics,
      characterClass,
      characterEquipment,
      characterModifiers,
      abilityScores
    })
    const json = JSON.stringify(actor, null, 2)
    const fileName = `${character.name} the ${characterClass.name}.json`
    download(json, fileName, 'application/json')
  }

  return <button onClick={handleExport}>Foundry VTT</button>
}

FoundryExport.propTypes = {
  character: PropTypes.object,
  characterStatistics: PropTypes.shape({
    hitPoints: PropTypes.number,
    armourClass: PropTypes.number,
    spell: PropTypes.string,
    hasSpells: PropTypes.bool,
    unarmouredAC: PropTypes.number
  }),
  characterClass: PropTypes.object,
  characterEquipment: PropTypes.shape({
    armour: PropTypes.array,
    weapons: PropTypes.array,
    adventuringGear: PropTypes.array,
    gold: PropTypes.number
  }),
  characterModifiers: PropTypes.objectOf(PropTypes.string),
  abilityScores: PropTypes.shape({
    strength: PropTypes.number,
    intelligence: PropTypes.number,
    wisdom: PropTypes.number,
    dexterity: PropTypes.number,
    constitution: PropTypes.number,
    charisma: PropTypes.number
  })
}
