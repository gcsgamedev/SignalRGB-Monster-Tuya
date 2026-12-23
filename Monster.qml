import QtQuick 2.15
import QtQuick.Controls 2.15
Item {
 anchors.fill: parent
 Column {
  anchors.centerIn: parent
  spacing: 10
  Label { text: 'Monster Tuya - Phase 3.3'; font.pixelSize: 20 }
  Label { text: 'Device lifecycle diagnostic only' }
  Label { text: 'No HTTP requests or RGB commands' }
  Label { text: 'Registered controllers: ' + service.controllers.length }
  Repeater { model: service.controllers; delegate: Label { text: model.modelData.obj.name } }
  Label { text: 'Search SignalRGB logs for [Monster 3.3]' }
 }
}
