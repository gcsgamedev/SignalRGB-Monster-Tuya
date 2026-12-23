import QtQuick 2.15
import QtQuick.Controls 2.15
Item {
 id: root
 anchors.fill: parent
 property int refreshTick: 0
 Timer { interval: 1000; running: true; repeat: true; onTriggered: root.refreshTick++ }
 Column {
  anchors.centerIn: parent
  spacing: 10
  Label { text: 'Monster Tuya - Phase 3.2'; font.pixelSize: 20 }
  Label { text: 'READ ONLY: no lighting commands or HTTP requests' }
  Label { text: 'Controllers: ' + service.controllers.length }
  Repeater {
   model: service.controllers
   delegate: Column {
    property var ctl: model.modelData.obj
    spacing: 3
    Label { text: ctl.name }
    Label { text: 'Initialized: ' + (root.refreshTick >= 0 ? String(ctl.diagInitialized) : '') }
    Label { text: 'Render calls: ' + (root.refreshTick >= 0 ? String(ctl.diagRenderCount) : '') }
    Label { text: 'Last render: ' + (root.refreshTick >= 0 ? String(ctl.diagLastRender) : '') }
    Label { text: 'Error: ' + (root.refreshTick >= 0 ? String(ctl.diagLastError) : '') }
    Label { text: 'HTTP attempts: ' + String(ctl.diagHttpAttempts) + ' (intentionally 0)' }
   }
  }
 }
}
